from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class QueryRequest(BaseModel):
    user_id: str = "default_user"
    message: str = Field(..., min_length=1, max_length=10000)
    session_id: Optional[str] = None
    trigger_source: str = "user_query"


class QueryResponse(BaseModel):
    thread_id: str
    session_id: str
    status: str = "processing"
    intent: Optional[str] = None
    active_domains: list[str] = Field(default_factory=list)
    priority: str = "low"


class SessionState(BaseModel):
    session_id: str
    user_id: str
    intent: Optional[str] = None
    active_domains: list[str] = Field(default_factory=list)
    priority: str = "low"
    final_response: Optional[str] = None
    error: Optional[str] = None
    retry_count: int = 0
    alerts_count: int = 0
    hitl_queue_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class HITLApproveRequest(BaseModel):
    thread_id: str
    action_ids: list[str] = Field(min_length=1)


class HITLRejectRequest(BaseModel):
    thread_id: str
    action_ids: list[str] = Field(min_length=1)
    reason: Optional[str] = None


class HITLResponse(BaseModel):
    thread_id: str
    status: str
    processed_actions: list[str]
    message: str


class WSMessage(BaseModel):
    type: str
    node: Optional[str] = None
    data: Optional[dict] = None
    thread_id: Optional[str] = None
    session_id: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class HealthResponse(BaseModel):
    status: str = "ok"
    version: str = "0.1.0"
    graph_loaded: bool = True


class TokenRequest(BaseModel):
    api_key: str = Field(..., min_length=1)
    user_id: str = "default_user"
    roles: list[str] = Field(default_factory=lambda: ["user"])


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
