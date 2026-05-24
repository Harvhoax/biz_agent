import json
import re
from typing import cast

from langchain_core.messages import HumanMessage, SystemMessage
from pydantic import BaseModel, Field

from bizagent.llm import get_llm
from bizagent.state import BusinessState, DomainName, PriorityLevel


class RouterOutput(BaseModel):
    intent: str = Field(description="One-line description of the user's intent")
    active_domains: list[DomainName] = Field(description="Business domains that need to handle this event")
    priority: PriorityLevel = Field(description="Urgency level")
    parallel_execution: bool = Field(description="True if domains can run in parallel")
    domain_tasks: dict[str, str | None] = Field(description="Specific sub-tasks per domain, or null if domain not needed")
    requires_hitl: bool = Field(description="True if this event involves irreversible actions needing approval")
    estimated_irreversible_actions: list[str] = Field(default_factory=list, description="Actions that will require HITL approval")


ROUTER_SYSTEM_PROMPT = """
You are the BizAgent Intent Router. Analyze the user query and output a routing decision as JSON.

DOMAINS & CAPABILITIES:
- ops: inventory levels, stock alerts, reorder points, shipping delays, supplier management, demand forecasting, warehouse capacity, logistics
- finance: invoice processing, PO matching, expense categorization, payment scheduling, GST validation, bank reconciliation, financial health, overdue payments, anomalies
- sales: lead scoring (BANT), lead enrichment, CRM pipeline, deal tracking, outreach drafting, renewal tracking, stale deal alerts, quota tracking
- hr: performance reviews, employee directory, task assignment, leave management, interview scheduling, onboarding, policy questions, recruitment pipeline, department overview

ROUTING RULES:
- performance review, employee query, leave request, task assignment, recruitment, interview → hr domain
- inventory, stock, shipping, warehouse, supplier, logistics → ops domain
- invoice, payment, GST, expense, reconciliation, bank → finance domain
- lead, deal, pipeline, CRM, sales quota, outreach, prospect → sales domain
- health check, audit, status overview → all relevant domains (multi_domain)
- cross-domain queries (e.g. "hire 3 engineers - check budget and schedule interviews") → hr + finance

PRIORITY RULES:
- critical: financial fraud, data breach, critical stockout, payroll issue
- high: overdue payments >15 days, low stock alerts, hiring decision, performance review deadline approaching, stale deals >14 days
- medium: invoice queries, lead scoring, policy questions, pending leave requests, task status check
- low: status checks, informational queries, directory lookup

Output ONLY valid JSON:
{
  "intent": "one-line description",
  "active_domains": ["ops","finance","sales","hr"],
  "priority": "low",
  "parallel_execution": true,
  "domain_tasks": {"ops":"task or null","finance":"task or null","sales":"task or null","hr":"task or null"},
  "requires_hitl": true,
  "estimated_irreversible_actions": ["action1"]
}
"""


def _extract_json(text: str) -> str:
    json_match = re.search(r"\{.*\}", text, re.DOTALL)
    if json_match:
        return json_match.group(0)
    return text


def _parse_router_output(raw: str) -> RouterOutput:
    json_str = _extract_json(raw)
    try:
        data = json.loads(json_str)
    except json.JSONDecodeError:
        raise ValueError(f"Failed to parse router JSON: {raw[:500]}")

    validated_domains: list[DomainName] = []
    for d in data.get("active_domains", []):
        if d in {"ops", "finance", "sales", "hr"}:
            validated_domains.append(cast(DomainName, d))

    return RouterOutput(
        intent=str(data.get("intent", "")),
        active_domains=validated_domains,
        priority=cast(PriorityLevel, data.get("priority", "low")),
        parallel_execution=bool(data.get("parallel_execution", False)),
        domain_tasks={k: (str(v) if v else None) for k, v in data.get("domain_tasks", {}).items()},
        requires_hitl=bool(data.get("requires_hitl", False)),
        estimated_irreversible_actions=[str(a) for a in data.get("estimated_irreversible_actions", [])],
    )


async def intent_router_node(state: BusinessState) -> BusinessState:
    llm = get_llm(temperature=0.0)
    user_message = ""
    if state.get("messages"):
        last_msg = state["messages"][-1]
        user_message = last_msg.content if hasattr(last_msg, "content") else str(last_msg)

    messages = [
        SystemMessage(content=ROUTER_SYSTEM_PROMPT),
        HumanMessage(content=f"Analyze and route:\n\n{user_message}"),
    ]

    response = llm.invoke(messages)
    raw_text = response.content if hasattr(response, "content") else str(response)

    try:
        router_output = _parse_router_output(raw_text)
    except ValueError as e:
        state["error"] = f"Router parse error: {e}"
        state["active_domains"] = []
        state["intent"] = "error"
        state["priority"] = "low"
        state["audit_trail"] = state.get("audit_trail", []) + [
            {"node": "intent_router", "status": "error", "error": str(e)}
        ]
        return state

    state["intent"] = router_output.intent
    state["active_domains"] = router_output.active_domains
    state["priority"] = router_output.priority

    state["audit_trail"] = state.get("audit_trail", []) + [{
        "node": "intent_router", "status": "ok",
        "intent": router_output.intent,
        "active_domains": router_output.active_domains,
        "priority": router_output.priority,
        "parallel_execution": router_output.parallel_execution,
        "requires_hitl": router_output.requires_hitl,
        "irreversible_actions": router_output.estimated_irreversible_actions,
    }]
    return state


ROUTING_MAP = {
    frozenset({"ops"}): "ops_only",
    frozenset({"finance"}): "finance_only",
    frozenset({"sales"}): "sales_only",
    frozenset({"hr"}): "hr_only",
}


def route_to_domains(state: BusinessState) -> str:
    if state.get("error"):
        return "error"
    domains = frozenset(state.get("active_domains", []))
    if len(domains) == 0:
        return "error"
    if len(domains) == 1:
        return ROUTING_MAP.get(domains, "error")
    return "multi_domain"
