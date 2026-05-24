from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import Depends, FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from langchain_core.messages import HumanMessage

from bizagent.config import settings
from bizagent.gateway.auth import create_token, decode_token, require_role
from bizagent.gateway.schemas import (
    HITLApproveRequest,
    HITLRejectRequest,
    HITLResponse,
    HealthResponse,
    QueryRequest,
    QueryResponse,
    SessionState,
    TokenRequest,
    TokenResponse,
)
from bizagent.gateway.ws_handler import ACTIVE_CONNECTIONS, stream_graph_events
from bizagent.graph.build import build_bizagent_graph
from bizagent.memory.episodic import episodic_memory
from bizagent.state import create_initial_state
from bizagent.utils import mask_pii

_graph: Any = None
_sessions: dict[str, dict] = {}
security = HTTPBearer(auto_error=False)


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _graph
    _graph = build_bizagent_graph()
    yield
    _graph = None


app = FastAPI(
    title="BizAgent Gateway",
    description="Business Management AI Agent System — API Gateway",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    if credentials is None:
        return {"sub": "demo_user", "roles": ["user"]}
    try:
        return decode_token(credentials.credentials)
    except Exception:
        return {"sub": "demo_user", "roles": ["user"]}


@app.get("/health", response_model=HealthResponse)
async def health():
    return HealthResponse(graph_loaded=_graph is not None)


@app.post("/token", response_model=TokenResponse)
async def login(req: TokenRequest):
    token = create_token(user_id=req.user_id, roles=req.roles or ["user"])
    return TokenResponse(access_token=token, token_type="bearer")


@app.post("/query", response_model=QueryResponse)
async def submit_query(req: QueryRequest, user: dict = Depends(get_current_user)):
    if _graph is None:
        raise HTTPException(status_code=503, detail="Graph not initialized")

    user_id = user.get("sub", req.user_id)
    masked_message = mask_pii(req.message)

    state = create_initial_state(
        user_id=user_id,
        session_id=req.session_id or "",
        trigger_source=req.trigger_source,
    )
    state["messages"] = [HumanMessage(content=masked_message)]

    config = {"configurable": {"thread_id": state["session_id"]}}

    try:
        result = await _graph.ainvoke(state, config)
    except Exception as e:
        await episodic_memory.log(
            session_id=state["session_id"],
            user_id=user_id,
            event_type="query",
            node="gateway",
            status="error",
            error=str(e),
        )
        raise HTTPException(status_code=500, detail=str(e))

    _sessions[state["session_id"]] = {
        "thread_id": config["configurable"]["thread_id"],
        "state": result,
    }

    await episodic_memory.log(
        session_id=state["session_id"],
        user_id=user_id,
        event_type="query",
        node="gateway",
        status="completed" if result.get("error") is None else "error",
        data={"intent": result.get("intent"), "domains": result.get("active_domains", [])},
        error=result.get("error"),
    )

    return QueryResponse(
        thread_id=config["configurable"]["thread_id"],
        session_id=state["session_id"],
        status="completed" if result.get("error") is None else "error",
        intent=result.get("intent"),
        active_domains=result.get("active_domains", []),
        priority=result.get("priority", "low"),
    )


@app.get("/session/{thread_id}", response_model=SessionState)
async def get_session(thread_id: str, user: dict = Depends(get_current_user)):
    for session_id, session_data in _sessions.items():
        if session_data.get("thread_id") == thread_id:
            state = session_data["state"]
            return SessionState(
                session_id=session_id,
                user_id=state.get("user_id", ""),
                intent=state.get("intent"),
                active_domains=state.get("active_domains", []),
                priority=state.get("priority", "low"),
                final_response=state.get("final_response"),
                error=state.get("error"),
                retry_count=state.get("retry_count", 0),
                alerts_count=len(state.get("alerts", [])),
                hitl_queue_count=len(state.get("hitl_queue", [])),
            )
    raise HTTPException(status_code=404, detail="Session not found")


@app.post("/session/approve", response_model=HITLResponse)
async def approve_hitl(req: HITLApproveRequest, user: dict = Depends(get_current_user)):
    if _graph is None:
        raise HTTPException(status_code=503, detail="Graph not initialized")

    for session_id, session_data in _sessions.items():
        if session_data.get("thread_id") == req.thread_id:
            state = session_data["state"]
            hitl_queue = state.get("hitl_queue", [])

            for item in hitl_queue:
                if item.get("id") in req.action_ids:
                    item["data"] = item.get("data", {})
                    item["data"]["approved"] = True

            config = {"configurable": {"thread_id": req.thread_id}}
            try:
                result = await _graph.ainvoke(None, config)
            except Exception as e:
                raise HTTPException(status_code=500, detail=str(e))

            _sessions[session_id]["state"] = result

            return HITLResponse(
                thread_id=req.thread_id,
                status="approved",
                processed_actions=req.action_ids,
                message=f"Approved {len(req.action_ids)} actions. Graph resumed.",
            )

    raise HTTPException(status_code=404, detail="Session not found")


@app.post("/session/reject", response_model=HITLResponse)
async def reject_hitl(req: HITLRejectRequest, user: dict = Depends(get_current_user)):
    for session_id, session_data in _sessions.items():
        if session_data.get("thread_id") == req.thread_id:
            state = session_data["state"]
            hitl_queue = state.get("hitl_queue", [])

            for item in hitl_queue:
                if item.get("id") in req.action_ids:
                    item["data"] = item.get("data", {})
                    item["data"]["approved"] = False
                    item["data"]["rejected"] = True
                    item["data"]["reject_reason"] = req.reason or "Rejected by user"

            _sessions[session_id]["state"] = state

            return HITLResponse(
                thread_id=req.thread_id,
                status="rejected",
                processed_actions=req.action_ids,
                message=f"Rejected {len(req.action_ids)} actions.",
            )

    raise HTTPException(status_code=404, detail="Session not found")


@app.websocket("/ws/{thread_id}")
async def websocket_endpoint(websocket: WebSocket, thread_id: str):
    await websocket.accept()

    for session_id, session_data in _sessions.items():
        if session_data.get("thread_id") == thread_id:
            config = {"configurable": {"thread_id": thread_id}}
            await stream_graph_events(
                websocket=websocket,
                thread_id=thread_id,
                graph=_graph,
                state=session_data["state"],
                config=config,
            )
            return

    await websocket.send_json({
        "type": "error",
        "thread_id": thread_id,
        "data": {"error": "Session not found. Submit a /query first."},
    })
    await websocket.close()
