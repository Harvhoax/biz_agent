import json
from datetime import datetime

from fastapi import WebSocket, WebSocketDisconnect

from bizagent.gateway.schemas import WSMessage

ACTIVE_CONNECTIONS: dict[str, set[WebSocket]] = {}


async def stream_graph_events(
    websocket: WebSocket,
    thread_id: str,
    graph,
    state: dict,
    config: dict,
) -> None:
    if thread_id not in ACTIVE_CONNECTIONS:
        ACTIVE_CONNECTIONS[thread_id] = set()
    ACTIVE_CONNECTIONS[thread_id].add(websocket)

    try:
        await websocket.send_json(
            WSMessage(
                type="graph_start",
                thread_id=thread_id,
                session_id=state.get("session_id", ""),
            ).model_dump(mode="json")
        )

        async for event in graph.astream_events(
            state,
            config,
            version="v2",
        ):
            event_type = event.get("event", "")
            event_name = event.get("name", "")

            if event_type in ("on_chain_start", "on_chain_end"):
                payload = {
                    "type": f"node_{'start' if event_type == 'on_chain_start' else 'end'}",
                    "node": event_name,
                    "data": {
                        k: str(v)[:500]
                        for k, v in event.get("data", {}).get("input", {}).items()
                        if k not in ("messages", "audit_trail")
                    }
                    if event.get("data", {}).get("input")
                    else None,
                    "thread_id": thread_id,
                }
                await websocket.send_json(
                    WSMessage(**payload).model_dump(mode="json")
                )

        await websocket.send_json(
            WSMessage(
                type="graph_complete",
                thread_id=thread_id,
            ).model_dump(mode="json")
        )

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json(
                WSMessage(
                    type="graph_error",
                    thread_id=thread_id,
                    data={"error": str(e)},
                ).model_dump(mode="json")
            )
        except Exception:
            pass
    finally:
        if thread_id in ACTIVE_CONNECTIONS:
            ACTIVE_CONNECTIONS[thread_id].discard(websocket)
            if not ACTIVE_CONNECTIONS[thread_id]:
                del ACTIVE_CONNECTIONS[thread_id]
