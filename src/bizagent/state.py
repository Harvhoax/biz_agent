import operator
from typing import Annotated, Literal, Optional, TypedDict

from langgraph.graph.message import add_messages

DomainName = Literal["ops", "finance", "sales", "hr"]
PriorityLevel = Literal["low", "medium", "high", "critical"]
TriggerSource = Literal["user_query", "webhook", "scheduled", "alert"]


class Alert(TypedDict, total=False):
    domain: DomainName
    severity: PriorityLevel
    title: str
    description: str
    action_required: bool


class HITLItem(TypedDict, total=False):
    id: str
    action_type: str
    description: str
    impact: str
    data: dict
    domain: DomainName
    expires_at: str


class DomainOutput(TypedDict, total=False):
    status: str
    summary: str
    alerts: list[Alert]
    insights: list[str]
    data: dict
    error: Optional[str]


class BusinessState(TypedDict):
    trigger_source: TriggerSource
    active_domains: list[DomainName]
    intent: str
    priority: PriorityLevel

    messages: Annotated[list, add_messages]
    user_id: str
    session_id: str

    ops_output: Optional[DomainOutput]
    finance_output: Optional[DomainOutput]
    sales_output: Optional[DomainOutput]
    hr_output: Optional[DomainOutput]

    alerts: Annotated[list[Alert], operator.add]
    hitl_queue: Annotated[list[HITLItem], operator.add]

    ltm_context: Optional[dict]
    audit_trail: Annotated[list[dict], operator.add]

    error: Optional[str]
    retry_count: int
    final_response: Optional[str]


def create_initial_state(
    user_id: str = "default_user",
    session_id: str = "",
    trigger_source: TriggerSource = "user_query",
) -> BusinessState:
    import uuid

    return BusinessState(
        trigger_source=trigger_source,
        active_domains=[],
        intent="",
        priority="low",
        messages=[],
        user_id=user_id,
        session_id=session_id or str(uuid.uuid4()),
        ops_output=None,
        finance_output=None,
        sales_output=None,
        hr_output=None,
        alerts=[],
        hitl_queue=[],
        ltm_context=None,
        audit_trail=[],
        error=None,
        retry_count=0,
        final_response=None,
    )
