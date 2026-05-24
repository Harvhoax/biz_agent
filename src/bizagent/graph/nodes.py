import asyncio
import json
import re
import time
import uuid
from typing import Any, cast

from bizagent.llm import get_llm
from bizagent.state import (
    BusinessState,
    DomainName,
    DomainOutput,
    HITLItem,
    PriorityLevel,
)
from bizagent.tools.stubs import MockTool, get_mock_tools


_DOMAIN_PROMPTS = {
    "ops": """You are the Operations & Logistics AI agent for a mid-size Indian business. Analyze the query using the tools available (inventory_db, shipping_api, supplier_contact_db, analytics_engine) and produce a structured analysis.

Available mock data context for reference:
- Current inventory: 2,450 SKUs active, 18 SKUs below reorder point (including SKU-8841 "Wireless Mouse Pro" at 12 units vs reorder 50, SKU-3392 "USB-C Cable 2m" at 8 units vs reorder 100)
- Open POs: 4 purchase orders in transit (2 from Shenzhen, 2 from Mumbai), expected delivery within 3-7 days
- Shipments: 42 active shipments, 3 delayed >2 days (Delhivery: AWB-99821 to Bangalore, BlueDart: AWB-77412 to Kolkata)
- Warehouse utilization: 78% capacity (Mumbai WH), 62% (Delhi WH)

Output ONLY valid JSON with keys: summary (1-2 sentences), insights (list of 3-5 strings), status (ok/warning/critical), recommendations (list of 2-3 actions), alerts (list of urgent items if any).""",

    "finance": """You are the Finance & Accounting AI agent for a mid-size Indian business. Analyze the query using available tools (accounting_system, transaction_db, bank_feed, vendor_terms_db, gst_validator) and produce a structured analysis.

Available mock data context for reference:
- Pending invoices: 15 invoices awaiting processing (total value: INR 8,42,300)
- Overdue payments: 3 vendors with payments >15 days overdue: ABC Corp (INR 1,20,000, 22 days), XYZ Supplies (INR 45,000, 18 days), LogiTrans (INR 78,500, 16 days)
- Upcoming payments due in 7 days: 8 invoices worth INR 4,15,000
- Bank balance: INR 28,50,000 across 2 current accounts
- GST filing deadline: 20th of next month
- Anomalies detected: Duplicate invoice from "TechParts Ltd" (INV-4456 and INV-4456-B, same amount INR 32,000)
- 3-way match failures: 2 invoices with quantity mismatch vs POs

Output ONLY valid JSON with keys: summary (1-2 sentences), insights (list of 3-5 strings), status (ok/warning/critical), recommendations (list of 2-3 actions), requires_hitl (true/false), hitl_actions (list of items needing approval).""",

    "sales": """You are the Sales & CRM AI agent for a mid-size Indian B2B SaaS company. Analyze the query using available tools (crm_read, lead_scoring_engine, company_db, linkedin_scraper, web_search) and produce a structured analysis.

Available mock data context for reference:
- Pipeline: 34 active deals worth INR 2.1 Cr total
- Stage breakdown: 12 in Discovery, 8 in Demo, 6 in Proposal, 5 in Negotiation, 3 in Closed-Won (this month)
- Leads: 23 new inbound leads from last 7 days (contact form, demo requests), 8 from trade show
- Scoring: 2 Hot (score >80), 7 Warm (50-79), 10 Nurture (20-49), 4 Disqualified
- Stale deals: 3 deals with no activity >14 days - "AcmeCorp" (INR 15L, last contact 21 days ago), "GlobalTech" (INR 8L, 16 days), "StartupX" (INR 3L, 18 days)
- Top performer: Meera Iyer (Sales Lead) - 146% of quarterly target
- Upcoming renewals: 5 contracts expiring in next 30 days worth INR 28L ARR

Output ONLY valid JSON with keys: summary (1-2 sentences), insights (list of 3-5 strings), status (ok/warning/critical), recommendations (list of 2-3 actions), lead_scores (if applicable).""",

    "hr": """You are the HR & People Operations AI agent for a mid-size company with 12 employees across 7 departments. Analyze the query using available tools (hr_system_read, task_scheduler, calendar_api, policy_rag) and produce a structured analysis.

REAL EMPLOYEE DATA:
=== EMPLOYEES ===
  EMP001 | Priya Sharma | Senior Software Engineer | Engineering | Perf: 4.2 | Status: active
  EMP002 | Arjun Patel | Product Manager | Product | Perf: 3.8 | Status: active
  EMP003 | Meera Iyer | Sales Lead | Sales | Perf: 4.6 | Status: active
  EMP004 | Karan Joshi | Finance Analyst | Finance | Perf: 3.5 | Status: active
  EMP005 | Sneha Gupta | HR Business Partner | HR | Perf: 4.0 | Status: active
  EMP006 | Amit Verma | Operations Manager | Operations | Perf: 4.3 | Status: active
  EMP007 | Divya Menon | Junior Engineer | Engineering | Perf: 3.2 | Status: active
  EMP008 | Rohan Das | Marketing Specialist | Marketing | Perf: 3.9 | Status: active
  EMP009 | Ananya Rao | Account Executive | Sales | Perf: 4.1 | Status: on_leave
  EMP010 | Vikram Singh | DevOps Engineer | Engineering | Perf: 4.5 | Status: active
  EMP011 | Neha Kapoor | VP Product | Product | Perf: 4.8 | Status: active
  EMP012 | Rahul Mehta | Engineering Manager | Engineering | Perf: 4.4 | Status: active

=== ACTIVE TASKS ===
  TSK001 | Q2 Performance Reviews | Assignee: Sneha Gupta | Priority: high | Status: in_progress | Due: 2026-06-15
  TSK002 | New Vendor Onboarding | Assignee: Amit Verma | Priority: medium | Status: pending | Due: 2026-06-10
  TSK003 | Invoice Reconciliation Q1 | Assignee: Karan Joshi | Priority: high | Status: in_progress | Due: 2026-06-05
  TSK004 | Lead Scoring Model Update | Assignee: Ananya Rao | Priority: medium | Status: pending | Due: 2026-06-20
  TSK005 | API Rate Limiter Implementation | Assignee: Priya Sharma | Priority: high | Status: in_progress | Due: 2026-06-08
  TSK006 | Recruitment Drive - Engineers | Assignee: Sneha Gupta | Priority: high | Status: in_progress | Due: 2026-06-30
  TSK007 | Monthly Financial Close | Assignee: Karan Joshi | Priority: high | Status: completed | Due: 2026-05-31
  TSK008 | Warehouse Capacity Planning | Assignee: Amit Verma | Priority: medium | Status: pending | Due: 2026-06-25

=== PERFORMANCE REVIEWS ===
  REV001 | Priya Sharma | Q1-2026 | Score: 4.2 | Status: completed | Strengths: Technical leadership, Mentoring | Improvements: Cross-team communication, Documentation
  REV002 | Arjun Patel | Q1-2026 | Score: 3.8 | Status: completed | Strengths: Stakeholder management, PRD quality | Improvements: Data-driven decisions, Timeline estimation
  REV003 | Meera Iyer | Q1-2026 | Score: 4.6 | Status: completed | Strengths: Exceeds quota, Team motivation | Improvements: CRM hygiene
  REV004 | Karan Joshi | Q1-2026 | Score: 3.5 | Status: completed | Improvements: Attention to detail, Proactive communication, GST knowledge
  REV005 | Divya Menon | Q1-2026 | Score: 3.2 | Status: completed | Strengths: Fast learner, Positive attitude | Improvements: Code quality, Testing practices, Async programming
  REV006 | Ananya Rao | Q2-2026 | Score: PENDING | Status: pending | Due: 2026-06-15
  REV007 | Rohan Das | Q2-2026 | Score: PENDING | Status: pending | Due: 2026-06-15
  REV008 | Vikram Singh | Q2-2026 | Score: PENDING | Status: pending | Due: 2026-06-15

=== LEAVE REQUESTS ===
  LEAVE001 | Ananya Rao | annual | 2026-05-20 to 2026-06-05 | 16 days | Status: approved
  LEAVE002 | Amit Verma | sick | 2026-06-01 to 2026-06-02 | 2 days | Status: pending
  LEAVE003 | Divya Menon | annual | 2026-06-20 to 2026-06-25 | 5 days | Status: pending
  LEAVE004 | Karan Joshi | annual | 2026-07-01 to 2026-07-03 | 3 days | Status: approved

=== DEPARTMENTS ===
  Engineering | Head: Rahul Mehta | Headcount: 4 | Open Roles: 3 | Avg Perf: 4.0
  Product | Head: Neha Kapoor | Headcount: 2 | Open Roles: 1 | Avg Perf: 4.3
  Sales | Head: Meera Iyer | Headcount: 2 | Open Roles: 0 | Avg Perf: 4.35
  Finance | Head: Anita Desai | Headcount: 1 | Open Roles: 0 | Avg Perf: 3.5
  HR | Head: Sneha Gupta | Headcount: 1 | Open Roles: 1 | Avg Perf: 4.0
  Operations | Head: Amit Verma | Headcount: 1 | Open Roles: 0 | Avg Perf: 4.3
  Marketing | Head: Neha Kapoor | Headcount: 1 | Open Roles: 1 | Avg Perf: 3.9

Output ONLY valid JSON with keys: summary (2-3 sentences), insights (list of 4-6 specific strings referencing real employee names/data), status (ok/warning/critical), recommendations (list of 2-4 actionable items), requires_hitl (true if hiring/firing/salary changes/sending offer letters), hitl_actions (list).""",
}


def _domain_node_stub(domain: DomainName) -> str:
    return domain


async def _run_single_domain(
    state: BusinessState,
    domain: DomainName,
    tools: dict[str, MockTool],
) -> DomainOutput:
    llm = get_llm()
    user_message = ""
    if state.get("messages"):
        last_msg = state["messages"][-1]
        user_message = last_msg.content if hasattr(last_msg, "content") else str(last_msg)

    domain_prompt = _DOMAIN_PROMPTS.get(
        domain,
        f"BAU-Domain Agent [{domain.upper()}]: Based on the context below, produce a brief analysis in JSON format with keys: summary, insights, status, recommendations."
    )

    prompt = f"""{domain_prompt}

USER QUERY: {user_message}
CLASSIFIED INTENT: {state.get('intent', '')}
PRIORITY: {state.get('priority', 'low')}

Analyze the user query against the available data. Reference specific data points (employee names, task IDs, invoice amounts, SKU codes, deal values, etc.) in your response. Be specific and actionable.

Output ONLY valid JSON:"""

    try:
        response = llm.invoke(prompt)
        raw = response.content if hasattr(response, "content") else str(response)

        json_match = re.search(r"\{.*\}", raw, re.DOTALL)
        data = json.loads(json_match.group(0)) if json_match else {}

        return DomainOutput(
            status=data.get("status", "ok"),
            summary=data.get("summary", f"[{domain.upper()}] analysis complete"),
            insights=data.get("insights", []),
            data=data,
        )
    except Exception as e:
        return DomainOutput(
            status="error",
            summary=f"[{domain.upper()}] failed: {e}",
            error=str(e),
        )


async def ops_node(state: BusinessState) -> BusinessState:
    tools = get_mock_tools()
    result = await _run_single_domain(state, "ops", tools)
    state["ops_output"] = result
    _handle_alerts(state, "ops", result)
    state["audit_trail"] = state.get("audit_trail", []) + [
        {"node": "ops_node", "status": result.get("status"), "timestamp": time.time()}
    ]
    return state


async def finance_node(state: BusinessState) -> BusinessState:
    tools = get_mock_tools()
    result = await _run_single_domain(state, "finance", tools)
    state["finance_output"] = result
    _handle_alerts(state, "finance", result)
    state["audit_trail"] = state.get("audit_trail", []) + [
        {"node": "finance_node", "status": result.get("status"), "timestamp": time.time()}
    ]
    return state


async def sales_node(state: BusinessState) -> BusinessState:
    tools = get_mock_tools()
    result = await _run_single_domain(state, "sales", tools)
    state["sales_output"] = result
    _handle_alerts(state, "sales", result)
    state["audit_trail"] = state.get("audit_trail", []) + [
        {"node": "sales_node", "status": result.get("status"), "timestamp": time.time()}
    ]
    return state


async def hr_node(state: BusinessState) -> BusinessState:
    tools = get_mock_tools()
    result = await _run_single_domain(state, "hr", tools)
    state["hr_output"] = result
    _handle_alerts(state, "hr", result)
    state["audit_trail"] = state.get("audit_trail", []) + [
        {"node": "hr_node", "status": result.get("status"), "timestamp": time.time()}
    ]
    return state


def _handle_alerts(state: BusinessState, domain: str, result: DomainOutput) -> None:
    if result.get("status") in ("critical", "warning"):
        state["alerts"] = state.get("alerts", []) + [
            {
                "domain": domain,
                "severity": result.get("status"),
                "title": f"{domain.upper()} {result.get('status', '').title()} Alert",
                "description": result.get("summary", ""),
                "action_required": result.get("status") == "critical",
            }
        ]


async def parallel_merger_node(state: BusinessState) -> BusinessState:
    domains = state.get("active_domains", [])
    tasks: dict[DomainName, asyncio.Task[DomainOutput]] = {}
    domain_map: dict[DomainName, str] = {
        "ops": "ops_output",
        "finance": "finance_output",
        "sales": "sales_output",
        "hr": "hr_output",
    }

    async def run_domain(d: DomainName) -> DomainOutput:
        return await _run_single_domain(state, d, get_mock_tools())

    for d in domains:
        if d in domain_map:
            tasks[d] = asyncio.create_task(run_domain(d))

    for d, task in tasks.items():
        try:
            result = await task
        except Exception as e:
            result = DomainOutput(status="error", error=str(e))
        state[domain_map[d]] = result
        _handle_alerts(state, d, result)

    state["audit_trail"] = state.get("audit_trail", []) + [
        {"node": "parallel_merger", "domains_processed": list(tasks.keys()), "timestamp": time.time()}
    ]
    return state


def check_hitl_required(state: BusinessState) -> str:
    if state.get("error"):
        return "no_hitl"
    has_hitl = len(state.get("hitl_queue", [])) > 0
    if has_hitl:
        return "hitl_needed"
    return "no_hitl"


async def hitl_gate_node(state: BusinessState) -> BusinessState:
    existing_ids = {item.get("id") for item in state.get("hitl_queue", [])}
    hitl_items: list[HITLItem] = []
    outputs: list[tuple[DomainName, DomainOutput | None]] = [
        ("ops", state.get("ops_output")),
        ("finance", state.get("finance_output")),
        ("sales", state.get("sales_output")),
        ("hr", state.get("hr_output")),
    ]

    for domain, output in outputs:
        if output and output.get("data", {}).get("requires_hitl"):
            hitl_actions = output.get("data", {}).get("hitl_actions", [])
            for action in hitl_actions:
                item_id = f"{domain}-{uuid.uuid4().hex[:8]}"
                if item_id not in existing_ids:
                    hitl_items.append(HITLItem(
                        id=item_id,
                        action_type=f"{domain}_action",
                        description=str(action),
                        impact="Pending human review",
                        data=output.get("data", {}),
                        domain=domain,
                    ))

    if hitl_items:
        state["hitl_queue"] = state.get("hitl_queue", []) + hitl_items
        state["audit_trail"] = state.get("audit_trail", []) + [
            {"node": "hitl_gate", "hitl_count": len(hitl_items), "timestamp": time.time()}
        ]
    return state


async def action_executor_node(state: BusinessState) -> BusinessState:
    queue = state.get("hitl_queue", [])
    approved = [item for item in queue if item.get("data", {}).get("approved", False)]
    for item in approved:
        item["data"]["executed"] = True
        item["data"]["executed_at"] = time.time()
    state["hitl_queue"] = [item for item in queue if item.get("data", {}).get("approved", False)]
    state["audit_trail"] = state.get("audit_trail", []) + [
        {"node": "action_executor", "executed_count": len(approved), "timestamp": time.time()}
    ]
    return state


async def synthesis_node(state: BusinessState) -> BusinessState:
    llm = get_llm()
    parts: list[str] = []
    for key, label in [
        ("ops_output", "Operations"),
        ("finance_output", "Finance"),
        ("sales_output", "Sales"),
        ("hr_output", "HR"),
    ]:
        output = state.get(cast(Any, key))
        if output:
            parts.append(
                f"## {label}\nSummary: {output.get('summary', 'N/A')}\n"
                f"Insights: {output.get('insights', [])}\n"
                f"Recommendations: {output.get('data', {}).get('recommendations', [])}"
            )

    domain_results = "\n\n".join(parts) if parts else "No domain outputs available."

    alerts_str = ""
    if state.get("alerts"):
        alerts_str = "\n\n## Alerts\n" + "\n".join(
            f"- [{a.get('domain', '?').upper()}] {a.get('title', '')}: {a.get('description', '')}"
            for a in state["alerts"]
        )

    prompt = f"""You are the BizAgent Executive Synthesizer. Combine the domain analysis into a professional executive summary.

FORMAT:
1. **Executive Summary** (2-3 sentences overview)
2. **Key Findings by Domain** (bullet points under each active domain, be specific — mention names, numbers, IDs)
3. **Cross-Domain Impact** (if multiple domains were analyzed, how they connect)
4. **Recommended Actions** (ranked by priority with responsible person/dept)
5. **Risk Alerts** (if any critical/warning items)

Domain Results:
{domain_results}
{alerts_str}

Intent: {state.get('intent', 'Unknown')}
Priority: {state.get('priority', 'low')}

Be specific. Reference actual employee names, task IDs, invoice amounts, and dates from the data."""

    response = llm.invoke(prompt)
    state["final_response"] = response.content if hasattr(response, "content") else str(response)
    state["audit_trail"] = state.get("audit_trail", []) + [
        {"node": "synthesis", "timestamp": time.time()}
    ]
    return state


async def memory_writer_node(state: BusinessState) -> BusinessState:
    from bizagent.memory.episodic import episodic_memory
    await episodic_memory.log(
        session_id=state.get("session_id", ""),
        user_id=state.get("user_id", ""),
        event_type="graph_run",
        node="memory_writer",
        status="error" if state.get("error") else "ok",
        data={
            "intent": state.get("intent", ""),
            "priority": state.get("priority", ""),
            "active_domains": state.get("active_domains", []),
            "alerts_count": len(state.get("alerts", [])),
            "hitl_items_count": len(state.get("hitl_queue", [])),
        },
        error=state.get("error"),
    )
    audit_entry = {
        "session_id": state.get("session_id", ""),
        "user_id": state.get("user_id", ""),
        "intent": state.get("intent", ""),
        "priority": state.get("priority", ""),
        "active_domains": state.get("active_domains", []),
        "alerts_count": len(state.get("alerts", [])),
        "hitl_items_count": len(state.get("hitl_queue", [])),
        "final_response_length": len(state.get("final_response", "") or ""),
        "error": state.get("error"),
        "completed_at": time.time(),
    }
    state["audit_trail"] = state.get("audit_trail", []) + [
        {"node": "memory_writer", "entry": audit_entry}
    ]
    return state


async def error_handler_node(state: BusinessState) -> BusinessState:
    state["retry_count"] = state.get("retry_count", 0) + 1
    error_msg = state.get("error", "Unknown error")
    state["final_response"] = (
        f"An error occurred: {error_msg}. Please try again or contact support."
    )
    state["audit_trail"] = state.get("audit_trail", []) + [
        {"node": "error_handler", "error": error_msg, "retry": state["retry_count"], "timestamp": time.time()}
    ]
    return state
