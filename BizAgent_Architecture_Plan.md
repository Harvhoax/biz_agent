# BizAgent — Business Management AI Agent System
### Architecture Plan · LangGraph + CrewAI Hybrid

---

## 1. EXECUTIVE OVERVIEW

**BizAgent** is a domain-aware, multi-agent orchestration system that sits as an intelligent layer on top of any existing business dashboard. It does not replace the dashboard — it augments it with autonomous reasoning, cross-domain awareness, and proactive action.

**Core Philosophy:** Bounded Agency. Agents reason freely within defined problem spaces, but every irreversible action (payments, emails, hiring decisions) passes through a human-in-the-loop (HITL) checkpoint.

**Framework Decision: LangGraph (Orchestrator) + CrewAI (Domain Crews)**

| Concern | LangGraph | CrewAI |
|---|---|---|
| Cross-domain routing | ✅ Graph edges + conditional routing | ❌ No native cross-crew routing |
| Persistent state across sessions | ✅ Built-in checkpointing | ❌ Session-scoped only |
| Human-in-the-loop checkpoints | ✅ First-class `interrupt_before` | ⚠️ Manual implementation |
| Domain agent collaboration | ⚠️ Verbose node definitions | ✅ Role/Goal/Backstory metaphor |
| Fault tolerance & resumption | ✅ Durable execution (v1.0+) | ❌ Restart required |
| Time-to-value per domain | ❌ More boilerplate | ✅ ~35 lines per agent |

**Verdict:** LangGraph handles the skeleton — state, routing, persistence, HITL gates, error recovery. CrewAI Crews live inside LangGraph nodes as domain execution engines. This is the emerging production pattern confirmed in 2025–2026 deployments.

---

## 2. SYSTEM ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────────┐
│                         DASHBOARD UI LAYER                          │
│     (Client's existing tool — React/Vue/Angular or custom)          │
│  ┌──────────────┐  ┌──────────────┐  ┌───────┐  ┌──────────────┐  │
│  │ Ops Widget   │  │Finance Widget│  │ Sales │  │   HR Widget  │  │
│  └──────┬───────┘  └──────┬───────┘  └───┬───┘  └──────┬───────┘  │
└─────────┼─────────────────┼──────────────┼──────────────┼──────────┘
          │                 │              │              │
          └─────────────────┴──────────────┴──────────────┘
                                    │
                         ┌──────────▼──────────┐
                         │   BizAgent Gateway  │  ← WebSocket / REST API
                         │  (FastAPI + Auth)   │
                         └──────────┬──────────┘
                                    │
                    ┌───────────────▼───────────────┐
                    │    LANGGRAPH ORCHESTRATOR     │
                    │                               │
                    │  ┌─────────────────────────┐  │
                    │  │   Global Business State │  │
                    │  │  {ops, finance, sales,  │  │
                    │  │   hr, alerts, hitl_queue}│  │
                    │  └────────────┬────────────┘  │
                    │               │               │
                    │  ┌────────────▼────────────┐  │
                    │  │   INTENT ROUTER NODE    │  │  ← Claude claude-sonnet-4-20250514
                    │  │  (classify + dispatch)  │  │
                    │  └──┬──────┬──────┬─────┬──┘  │
                    │     │      │      │     │      │
                    │  ┌──▼─┐ ┌──▼─┐ ┌──▼─┐ ┌▼──┐  │
                    │  │OPS │ │FIN │ │SALE│ │ HR│  │  ← CrewAI Domain Nodes
                    │  │NODE│ │NODE│ │NODE│ │NOD│  │
                    │  └──┬─┘ └──┬─┘ └──┬─┘ └┬──┘  │
                    │     └──────┴──────┴─────┘      │
                    │               │               │
                    │  ┌────────────▼────────────┐  │
                    │  │   SYNTHESIS + HITL NODE │  │
                    │  │  (merge outputs, gate   │  │
                    │  │   irreversible actions) │  │
                    │  └────────────┬────────────┘  │
                    │               │               │
                    │  ┌────────────▼────────────┐  │
                    │  │   MEMORY + AUDIT NODE   │  │
                    │  │  (persist, log, learn)  │  │
                    │  └─────────────────────────┘  │
                    └───────────────────────────────┘
                                    │
              ┌─────────────────────┼──────────────────────┐
              │                     │                      │
    ┌─────────▼──────┐    ┌─────────▼───────┐   ┌────────▼────────┐
    │  Tool Registry │    │ Vector Memory   │   │  Audit Log DB   │
    │  (MCP Servers) │    │ (LTM per domain)│   │  (Postgres)     │
    └────────────────┘    └─────────────────┘   └─────────────────┘
```

---

## 3. LANGGRAPH STATE SCHEMA

```python
# state.py
from typing import TypedDict, Annotated, Literal, Optional
from langgraph.graph.message import add_messages
import operator

class BusinessState(TypedDict):
    # Core routing
    trigger_source: str                    # "user_query" | "webhook" | "scheduled" | "alert"
    active_domains: list[str]              # ["ops", "finance", "sales", "hr"]
    intent: str                            # Classified intent string
    priority: Literal["low","medium","high","critical"]

    # Conversation
    messages: Annotated[list, add_messages]
    user_id: str
    session_id: str

    # Domain outputs (each domain node writes here)
    ops_output: Optional[dict]
    finance_output: Optional[dict]
    sales_output: Optional[dict]
    hr_output: Optional[dict]

    # Cross-domain signals
    alerts: Annotated[list, operator.add]  # Accumulates across nodes
    hitl_queue: Annotated[list, operator.add]  # Actions pending approval

    # Memory references
    ltm_context: Optional[dict]            # Retrieved long-term memory
    audit_trail: Annotated[list, operator.add]

    # Control
    error: Optional[str]
    retry_count: int
    final_response: Optional[str]
```

---

## 4. INTENT ROUTER NODE

The router uses Claude claude-sonnet-4-20250514 with a structured output schema to classify every incoming trigger into one or more domains, set priority, and build a routing plan.

```python
# router_node.py
ROUTER_SYSTEM_PROMPT = """
You are the central dispatch intelligence for BizAgent, a business management 
AI system. Your job is to analyze an incoming event/query and output a 
structured routing decision.

Output ONLY valid JSON matching this schema:
{
  "intent": "<one-line description>",
  "active_domains": ["ops"|"finance"|"sales"|"hr"],  // can be multiple
  "priority": "low"|"medium"|"high"|"critical",
  "parallel_execution": true|false,  // can domains run in parallel?
  "domain_tasks": {
    "ops": "<specific sub-task or null>",
    "finance": "<specific sub-task or null>",
    "sales": "<specific sub-task or null>",
    "hr": "<specific sub-task or null>"
  },
  "requires_hitl": true|false,
  "estimated_irreversible_actions": ["<action1>", ...]
}

Rules:
- critical priority: financial transactions >threshold, hiring decisions, data deletion
- high priority: low stock alerts, payment overdue, pipeline stage changes
- parallel_execution: true when domains are independent (e.g., invoice + CRM update)
- requires_hitl: true for any payment, external email, offer letters, deletions
"""
```

---

## 5. DOMAIN NODES — CrewAI CREWS

### 5.1 Operations & Logistics Crew

**Responsibilities:** Inventory tracking, shipping status, stock alerts, supplier management, demand forecasting.

```python
# crews/ops_crew.py
from crewai import Agent, Task, Crew, Process

class OperationsCrew:
    def __init__(self, tools):
        self.inventory_analyst = Agent(
            role="Inventory & Supply Chain Analyst",
            goal="""Monitor real-time inventory levels, identify stock-out risks 
                    3–7 days in advance, and surface shipping bottlenecks before 
                    they impact fulfillment SLAs.""",
            backstory="""You are a seasoned supply chain specialist with deep 
                         expertise in Indian logistics networks (Delhivery, 
                         BlueDart, DTDC) and ERP systems. You think in terms 
                         of reorder points, safety stock, and OTIF metrics.""",
            tools=[tools.inventory_db, tools.erp_connector, tools.shipping_api],
            verbose=True, allow_delegation=False
        )

        self.logistics_coordinator = Agent(
            role="Logistics & Fulfillment Coordinator",
            goal="""Identify shipment delays, reroute where possible, escalate 
                    critical delays to the human operator, and draft supplier 
                    communications when needed.""",
            backstory="""You have managed last-mile and 3PL operations. You 
                         understand AWB tracking, POD reconciliation, and how 
                         to read between the lines of courier status codes.""",
            tools=[tools.shipping_api, tools.supplier_contact_db, tools.email_draft],
            verbose=True, allow_delegation=True
        )

        self.demand_forecaster = Agent(
            role="Demand Forecasting Specialist",
            goal="""Analyze sales velocity, seasonal trends, and upcoming 
                    campaigns to produce 30/60/90-day demand forecasts and 
                    recommend purchase quantities.""",
            backstory="""You combine statistical models (moving averages, 
                         exponential smoothing) with LLM reasoning to explain 
                         forecast drivers in plain business language.""",
            tools=[tools.sales_history_db, tools.calendar_api, tools.analytics_engine],
            verbose=True, allow_delegation=False
        )

    def build_tasks(self, task_description: str, context: dict) -> list[Task]:
        stock_audit = Task(
            description=f"""
                Perform a full inventory audit given this context: {context}
                Task: {task_description}
                
                Specifically:
                1. Pull current stock levels for all SKUs below or approaching reorder point
                2. Check last 7-day sales velocity for each flagged SKU
                3. Check inbound PO status — are restocks already in transit?
                4. Identify any SKUs with zero movement (dead stock risk)
                Output: JSON with flagged_skus, criticality_level, recommended_actions
            """,
            agent=self.inventory_analyst,
            expected_output="Structured JSON inventory audit report"
        )

        shipping_check = Task(
            description="""
                Check all open shipments for delays.
                1. Pull all shipments with status != 'Delivered' older than expected delivery
                2. Categorize: Minor delay (<2 days), Significant (2-5 days), Critical (>5 days)
                3. For critical delays: draft a supplier/carrier escalation message
                4. Identify systemic bottlenecks (same city, same carrier, same route)
                Output: delay_report with escalation drafts
            """,
            agent=self.logistics_coordinator,
            context=[stock_audit],
            expected_output="Delay report with escalation drafts"
        )

        forecast = Task(
            description="""
                Based on the stock audit, generate demand forecasts for flagged SKUs.
                1. Pull 90-day sales history
                2. Identify upcoming events (sales campaigns, holidays) from calendar
                3. Produce 30-day demand forecast with confidence interval
                4. Recommend reorder quantities and timing
                Output: forecast_report with purchase recommendations
            """,
            agent=self.demand_forecaster,
            context=[stock_audit],
            expected_output="Demand forecast with reorder recommendations"
        )

        return [stock_audit, shipping_check, forecast]

    def run(self, task_description: str, context: dict) -> dict:
        crew = Crew(
            agents=[self.inventory_analyst, self.logistics_coordinator, self.demand_forecaster],
            tasks=self.build_tasks(task_description, context),
            process=Process.hierarchical,
            manager_llm="claude-sonnet-4-20250514",
            verbose=True
        )
        return crew.kickoff()
```

**Tools Required for Ops:**
- `inventory_db` — read/write to ERP inventory tables
- `erp_connector` — SAP/Tally/Zoho Inventory connector
- `shipping_api` — Delhivery, Shiprocket, or custom courier APIs
- `supplier_contact_db` — supplier contact + SLA database
- `email_draft` — create draft (NOT send — HITL gate sends)
- `analytics_engine` — statistical forecasting functions

---

### 5.2 Finance & Admin Crew

**Responsibilities:** Invoice ingestion, PO matching, expense categorization, payment queue management, financial anomaly detection.

```python
# crews/finance_crew.py
class FinanceCrew:
    def __init__(self, tools):
        self.invoice_processor = Agent(
            role="Accounts Payable Specialist",
            goal="""Extract structured data from invoices (PDF/image/email), 
                    validate against purchase orders, flag discrepancies, and 
                    prepare clean data for payment processing.""",
            backstory="""You are a meticulous AP specialist trained on Indian 
                         GST invoice formats, TDS requirements, and vendor 
                         compliance. You catch 3-way match failures before 
                         they become payment disputes.""",
            tools=[tools.pdf_extractor, tools.ocr_engine, tools.po_database,
                   tools.gst_validator, tools.accounting_system],
            verbose=True
        )

        self.expense_categorizer = Agent(
            role="Financial Controller & Expense Analyst",
            goal="""Categorize all incoming transactions to the correct GL codes, 
                    cost centers, and tax categories. Flag anomalies, duplicate 
                    payments, and policy violations.""",
            backstory="""You think like a CFO — every expense is either an 
                         investment or a waste. You know the chart of accounts 
                         intimately and can spot a miscategorized item instantly.""",
            tools=[tools.accounting_system, tools.transaction_db, tools.policy_docs],
            verbose=True
        )

        self.payment_scheduler = Agent(
            role="Treasury & Payment Operations Manager",
            goal="""Build an optimal payment queue that maximizes early-payment 
                    discounts, avoids late payment penalties, and maintains healthy 
                    cash flow. All payment actions go to HITL queue.""",
            backstory="""You manage working capital like a chess game — timing 
                         payments to capture 2/10 Net 30 discounts while keeping 
                         enough runway. You never initiate a payment; you only 
                         recommend and queue.""",
            tools=[tools.accounting_system, tools.bank_feed, tools.vendor_terms_db],
            verbose=True
        )

    def build_tasks(self, task_description: str, context: dict) -> list[Task]:
        invoice_task = Task(
            description=f"""
                Process incoming invoices: {task_description}
                Context: {context}
                
                For each invoice:
                1. Extract: vendor, invoice_number, date, line_items, GST_breakdown, total
                2. Match against open POs — check quantity, rate, and vendor
                3. Flag: price variance >5%, quantity mismatch, missing PO reference
                4. Validate GST numbers against GST portal (if connected)
                5. Output matched vs unmatched invoices with discrepancy details
            """,
            agent=self.invoice_processor,
            expected_output="Invoice processing report with match status"
        )

        categorization_task = Task(
            description="""
                For all matched invoices and recent bank transactions:
                1. Assign GL code, cost center, and tax category
                2. Flag any amount >threshold or new vendor (anomaly check)
                3. Check for duplicate invoices (same vendor + amount ± 3 days)
                4. Identify policy violations (e.g., expense category limits)
                Output: categorized transaction list with flags
            """,
            agent=self.expense_categorizer,
            context=[invoice_task],
            expected_output="Categorized transactions with anomaly flags"
        )

        payment_task = Task(
            description="""
                Build payment queue for HITL approval:
                1. Prioritize by: due date, early payment discount, vendor relationship score
                2. Calculate cash impact for each payment scenario
                3. Group payments by bank/method for batch efficiency
                4. Flag any vendor with overdue payments (relationship risk)
                5. Output: ordered payment queue for human approval — DO NOT execute
            """,
            agent=self.payment_scheduler,
            context=[invoice_task, categorization_task],
            expected_output="Prioritized payment queue (pending human approval)"
        )

        return [invoice_task, categorization_task, payment_task]
```

**HITL Gate — Finance:** Any item in payment queue requires CFO/Finance Manager approval before BizAgent calls the bank API. The HITL checkpoint in LangGraph `interrupt_before=["execute_payment_node"]` freezes execution, pushes to dashboard, and resumes only on explicit approval.

---

### 5.3 Sales & CRM Crew

**Responsibilities:** Lead ingestion, enrichment & scoring, CRM update, personalized outreach drafting, pipeline forecasting.

```python
# crews/sales_crew.py
class SalesCrew:
    def __init__(self, tools):
        self.lead_researcher = Agent(
            role="Lead Intelligence & Enrichment Specialist",
            goal="""Take raw lead data from contact forms, enriched with 
                    public signals (LinkedIn, company website, funding data), 
                    and produce a comprehensive lead profile with verified 
                    contact details and company context.""",
            backstory="""You are a B2B intelligence analyst. You know how to 
                         read between the lines of a contact form — job title 
                         signals authority, company size signals deal size, 
                         industry signals pain points. You enrich first, 
                         score second.""",
            tools=[tools.web_search, tools.linkedin_scraper, tools.clearbit_api,
                   tools.company_db, tools.crm_read],
            verbose=True
        )

        self.lead_scorer = Agent(
            role="Sales Qualification & ICP Analyst",
            goal="""Score leads against the Ideal Customer Profile (ICP) using 
                    BANT framework (Budget, Authority, Need, Timeline) plus 
                    firmographic fit. Produce a numerical score and recommended 
                    next action.""",
            backstory="""You have closed hundreds of deals and lost more. You 
                         know that fast, accurate qualification is the highest-
                         leverage sales activity. You score dispassionately — 
                         a low-score lead gets a polite auto-reply; a high-score 
                         lead gets a personal call within the hour.""",
            tools=[tools.icp_config, tools.historical_deals_db, tools.scoring_engine],
            verbose=True
        )

        self.outreach_writer = Agent(
            role="Personalized Outreach & Communication Specialist",
            goal="""Draft hyper-personalized first-touch emails that reference 
                    the lead's specific context, company pain points, and how 
                    the product solves their exact problem. Never generic. 
                    Always specific.""",
            backstory="""You are a copywriter who has read every email by 
                         great salespeople. Your emails feel like they were 
                         written by someone who spent an hour researching the 
                         recipient — because you did. Every email has: a 
                         specific hook, a clear value prop tied to their 
                         context, and one clean CTA.""",
            tools=[tools.crm_read, tools.email_draft, tools.product_knowledge_base],
            verbose=True
        )

        self.crm_updater = Agent(
            role="CRM Data Quality & Pipeline Manager",
            goal="""Keep the CRM as a source of truth. Update contact records, 
                    create deals, assign pipeline stages, set follow-up tasks, 
                    and tag leads accurately. Zero duplicate records.""",
            backstory="""You are obsessive about data hygiene. A messy CRM 
                         costs deals. You deduplicate, merge, tag, and annotate 
                         with surgical precision.""",
            tools=[tools.crm_write, tools.crm_read, tools.task_scheduler],
            verbose=True
        )
```

**Lead Scoring Model (BANT + Firmographic):**

```python
SCORING_WEIGHTS = {
    # BANT
    "budget_indicated": 25,        # mentioned budget / company revenue proxy
    "authority_level": 20,         # C-suite=20, VP=15, Manager=8, IC=3
    "need_urgency": 20,            # explicit pain point mentioned
    "timeline_stated": 15,         # "looking to implement in Q2" = 15
    
    # Firmographic fit
    "company_size_fit": 10,        # matches ICP employee range
    "industry_fit": 10,            # matches target verticals
    
    # Engagement signals
    "page_depth": 5,               # pricing page viewed = 5, blog = 1
    "inbound_vs_outbound": -5,     # outbound leads scored lower baseline
}
# Score 0-100. Routing:
# 80-100: Hot → immediate personal reply + AE assigned
# 50-79: Warm → personalized email + SDR follow-up task
# 20-49: Nurture → drip sequence enrollment
# 0-19: Disqualified → polite decline template
```

---

### 5.4 HR & People Operations Crew

**Responsibilities:** Policy Q&A, interview scheduling, onboarding coordination, leave management, offer letter drafting.

```python
# crews/hr_crew.py
class HRCrew:
    def __init__(self, tools):
        self.policy_advisor = Agent(
            role="HR Policy & Compliance Advisor",
            goal="""Answer employee questions about company policy accurately 
                    and empathetically, citing the exact policy section. 
                    Escalate ambiguous edge cases to HR Manager.""",
            backstory="""You are a knowledgeable HR generalist who has memorized 
                         the employee handbook but delivers answers with warmth, 
                         not legalese. You know when to answer directly and when 
                         to say 'let me connect you with the HR team'.""",
            tools=[tools.policy_rag, tools.hr_system_read, tools.escalation_tool],
            verbose=True
        )

        self.interview_coordinator = Agent(
            role="Talent Acquisition & Scheduling Coordinator",
            goal="""Coordinate interview schedules across candidates, 
                    interviewers, and hiring managers. Find optimal slots, 
                    send calendar invites (HITL-gated), and manage reschedule 
                    requests without human intervention where possible.""",
            backstory="""You are a scheduling wizard who treats every candidate's 
                         time as precious. You read calendar availability, 
                         propose slots, handle timezone math, and draft 
                         professional interview confirmation emails.""",
            tools=[tools.calendar_api, tools.ats_system, tools.email_draft,
                   tools.video_conf_api],
            verbose=True
        )

        self.onboarding_coordinator = Agent(
            role="Employee Onboarding & Lifecycle Manager",
            goal="""Orchestrate the end-to-end onboarding checklist for new 
                    hires: IT provisioning requests, document collection, 
                    buddy assignment, first-week schedule creation.""",
            backstory="""You know that the first 30 days define an employee's 
                         tenure. You run onboarding like a product launch — 
                         every task has an owner and a deadline.""",
            tools=[tools.hr_system_write, tools.task_scheduler, tools.it_ticketing,
                   tools.email_draft],
            verbose=True
        )
```

**Policy RAG Pipeline:**
```
policy_docs (PDF/Notion/Confluence)
    → chunk (512 tokens, 64 overlap)
    → embed (text-embedding-3-small)
    → store (Pinecone / Qdrant)
    → retrieve (top-5 semantic + keyword hybrid)
    → rerank (Cohere rerank-v3)
    → answer with citations
```

---

## 6. LANGGRAPH ORCHESTRATION GRAPH

```python
# graph.py
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.postgres import PostgresSaver
from langgraph.types import interrupt

def build_bizagent_graph(tools, crews):
    graph = StateGraph(BusinessState)

    # ── Nodes ────────────────────────────────────────────────────────
    graph.add_node("intent_router", intent_router_node)
    graph.add_node("ops_node", lambda s: ops_node(s, crews.ops))
    graph.add_node("finance_node", lambda s: finance_node(s, crews.finance))
    graph.add_node("sales_node", lambda s: sales_node(s, crews.sales))
    graph.add_node("hr_node", lambda s: hr_node(s, crews.hr))
    graph.add_node("parallel_merger", parallel_merger_node)
    graph.add_node("hitl_gate", hitl_gate_node)        # Interrupt point
    graph.add_node("action_executor", action_executor_node)
    graph.add_node("synthesis", synthesis_node)
    graph.add_node("memory_writer", memory_writer_node)
    graph.add_node("error_handler", error_handler_node)

    # ── Edges ─────────────────────────────────────────────────────────
    graph.add_edge(START, "intent_router")

    # Conditional routing from intent_router
    graph.add_conditional_edges(
        "intent_router",
        route_to_domains,                   # returns list of domain names
        {
            "ops_only":       "ops_node",
            "finance_only":   "finance_node",
            "sales_only":     "sales_node",
            "hr_only":        "hr_node",
            "multi_domain":   "parallel_merger",  # fan-out handled inside
            "error":          "error_handler"
        }
    )

    # All domain nodes → synthesis (via parallel_merger if multi)
    for domain in ["ops_node", "finance_node", "sales_node", "hr_node", "parallel_merger"]:
        graph.add_conditional_edges(
            domain,
            check_hitl_required,
            {"hitl_needed": "hitl_gate", "no_hitl": "synthesis"}
        )

    graph.add_edge("hitl_gate", "action_executor")     # Resumes after approval
    graph.add_edge("action_executor", "synthesis")
    graph.add_edge("synthesis", "memory_writer")
    graph.add_edge("memory_writer", END)
    graph.add_edge("error_handler", "synthesis")

    # ── Persistence (Postgres checkpointer) ──────────────────────────
    checkpointer = PostgresSaver.from_conn_string(settings.POSTGRES_URI)
    
    return graph.compile(
        checkpointer=checkpointer,
        interrupt_before=["hitl_gate"]     # Freeze before any irreversible action
    )
```

**Parallel Execution Pattern for Multi-Domain Events:**
```python
async def parallel_merger_node(state: BusinessState) -> BusinessState:
    """Fan-out to active domains concurrently, merge results."""
    import asyncio
    tasks = []
    if "ops" in state["active_domains"]:
        tasks.append(run_ops_async(state))
    if "finance" in state["active_domains"]:
        tasks.append(run_finance_async(state))
    if "sales" in state["active_domains"]:
        tasks.append(run_sales_async(state))
    if "hr" in state["active_domains"]:
        tasks.append(run_hr_async(state))
    
    results = await asyncio.gather(*tasks, return_exceptions=True)
    # Merge results back into state
    return merge_domain_results(state, results)
```

---

## 7. TOOL REGISTRY (MCP-Compatible)

```python
# tools/registry.py
TOOL_REGISTRY = {
    # ── Data Sources ─────────────────────────────────────────────────
    "inventory_db":       MCPTool("erp://inventory", ops=["read","write"]),
    "po_database":        MCPTool("erp://purchase_orders", ops=["read"]),
    "transaction_db":     MCPTool("accounting://transactions", ops=["read"]),
    "sales_history_db":   MCPTool("crm://deals_closed", ops=["read"]),
    "hr_system_read":     MCPTool("hris://employees", ops=["read"]),
    "hr_system_write":    MCPTool("hris://employees", ops=["write"]),  # HITL-gated
    "crm_read":           MCPTool("crm://contacts_deals", ops=["read"]),
    "crm_write":          MCPTool("crm://contacts_deals", ops=["write"]),
    
    # ── External APIs ─────────────────────────────────────────────────
    "shipping_api":       RestTool("https://api.shiprocket.in/v1/..."),
    "gst_validator":      RestTool("https://api.gst.gov.in/..."),
    "calendar_api":       GoogleCalendarTool(),
    "video_conf_api":     ZoomMeetTool(),
    "linkedin_scraper":   BrightDataTool(),
    "web_search":         BraveSearchTool(),
    
    # ── Document Processing ───────────────────────────────────────────
    "pdf_extractor":      PDFExtractTool(backend="pdfplumber"),
    "ocr_engine":         OCRTool(backend="google_vision"),
    
    # ── Communication (ALL HITL-gated) ───────────────────────────────
    "email_draft":        EmailDraftTool(send=False),  # Creates draft only
    "email_send":         EmailSendTool(requires_approval=True),
    
    # ── AI/ML Tools ───────────────────────────────────────────────────
    "scoring_engine":     LocalScoringTool(),
    "analytics_engine":   StatsForecastTool(),
    "policy_rag":         RAGTool(collection="hr_policies"),
    
    # ── Internal ─────────────────────────────────────────────────────
    "task_scheduler":     TaskSchedulerTool(),
    "it_ticketing":       JiraServiceDeskTool(),
    "escalation_tool":    EscalationTool(notify_channel="slack"),
}

# HITL Gate Registry — these tools NEVER execute without human approval
HITL_REQUIRED_TOOLS = {
    "bank_transfer", "email_send", "crm_delete", "hr_system_write",
    "offer_letter_send", "po_create", "contract_sign"
}
```

---

## 8. DASHBOARD INTEGRATION LAYER

### 8.1 Widget API Contract

Each domain exposes a standardized widget endpoint:

```typescript
// types/widget.ts
interface BizAgentWidgetData {
  domain: "ops" | "finance" | "sales" | "hr";
  summary: string;              // 1-line status for dashboard header
  alerts: Alert[];              // Actionable items with severity
  insights: Insight[];          // AI-generated business insights
  hitl_pending: HITLItem[];     // Actions awaiting approval
  last_updated: ISO8601String;
  session_id: string;           // For resuming LangGraph checkpoints
}

interface HITLItem {
  id: string;
  action_type: string;          // "payment" | "email_send" | "hire" | ...
  description: string;
  impact: string;               // Plain-English impact statement
  data: object;                 // Full action payload
  approve_url: string;          // POST endpoint to resume graph
  reject_url: string;
  expires_at: ISO8601String;
}
```

### 8.2 Real-Time Streaming (WebSocket)

```python
# gateway/ws_handler.py
@app.websocket("/ws/{session_id}")
async def bizagent_stream(websocket: WebSocket, session_id: str):
    """Stream LangGraph node outputs to dashboard in real-time."""
    await websocket.accept()
    
    async for event in graph.astream_events(
        input={"session_id": session_id},
        config={"configurable": {"thread_id": session_id}},
        version="v2"
    ):
        if event["event"] == "on_chain_stream":
            await websocket.send_json({
                "type": "node_update",
                "node": event["name"],
                "data": event["data"]
            })
        elif event["event"] == "on_chain_end" and event["name"] == "hitl_gate":
            await websocket.send_json({
                "type": "hitl_interrupt",
                "pending_actions": event["data"]["hitl_queue"]
            })
```

### 8.3 Dashboard Overlay Component (React)

```tsx
// components/BizAgentOverlay.tsx
// Floats over existing dashboard as a non-intrusive panel
// Expands on demand, collapses to a pulsing status dot

const BizAgentOverlay = () => {
  const [expanded, setExpanded] = useState(false);
  const { alerts, hitlQueue, domainStatus } = useBizAgentStream();
  
  return (
    <div className={`biz-agent-panel ${expanded ? 'expanded' : 'collapsed'}`}>
      {/* Status dot — shows alert count */}
      <StatusDot alertCount={alerts.length} onClick={() => setExpanded(true)} />
      
      {expanded && (
        <AgentPanel>
          <DomainStatusGrid domains={domainStatus} />
          <AlertFeed alerts={alerts} />
          <HITLApprovalQueue items={hitlQueue} />
          <AgentChatInput onSend={sendToAgent} />
        </AgentPanel>
      )}
    </div>
  );
};
```

---

## 9. MEMORY ARCHITECTURE

```
Short-Term Memory (STM):  LangGraph State (in-flight, per session)
Working Memory (WM):      Redis (cross-session context, 24h TTL)
Long-Term Memory (LTM):   Qdrant vector store, partitioned by domain
Episodic Memory:          Postgres (structured audit log + outcomes)

LTM Schema per domain:
{
  "domain": "finance",
  "event_type": "invoice_processed",
  "summary": "Vendor ABC — recurring 3-way match failure pattern",
  "embedding": [...],
  "metadata": {
    "vendor_id": "V-123",
    "occurrence_count": 5,
    "resolution_pattern": "manual_override",
    "business_impact": "avg 3-day payment delay"
  }
}

Memory Retrieval: At graph start, memory_reader_node pulls top-5 
relevant LTM entries per active domain and injects into state.ltm_context.
This gives agents institutional memory — they learn from past patterns.
```

---

## 10. PROACTIVE ALERT ENGINE

BizAgent is not just reactive — it runs scheduled sweeps:

```python
# scheduler.py
SCHEDULED_SWEEPS = [
    # Operations
    CronJob("0 8 * * *",    trigger="Check all inventory reorder points"),
    CronJob("0 */4 * * *",  trigger="Scan open shipments for delays"),
    
    # Finance
    CronJob("0 9 * * 1",    trigger="Weekly AP aging report"),
    CronJob("0 */1 * * *",  trigger="Scan email for new invoices"),
    CronJob("0 10 * * *",   trigger="Check payments due in next 5 days"),
    
    # Sales
    CronJob("0 8 * * *",    trigger="Check new contact form submissions"),
    CronJob("0 14 * * *",   trigger="Pipeline stale deal audit (>14 days no activity)"),
    
    # HR
    CronJob("0 9 * * 1",    trigger="Check pending interview schedules"),
    CronJob("0 17 * * 5",   trigger="Weekly headcount and open roles summary"),
]
```

---

## 11. SECURITY & COMPLIANCE

| Layer | Control |
|---|---|
| Authentication | JWT + API key, per-domain RBAC |
| Tool Authorization | Every HITL-gated tool requires explicit user role claim |
| Data Isolation | Domain agents cannot read outside their tool scope |
| Audit Trail | Every agent action logged to append-only Postgres table |
| LLM Input Sanitization | Prompt injection detection before routing |
| PII Handling | Employee data masked in LLM context beyond last 4 chars |
| Indian Compliance | GST validation, TDS category enforcement, DPDP Act data residency |

---

## 12. TECH STACK SUMMARY

```
Orchestration:     LangGraph v1.x (Python)
Domain Agents:     CrewAI (nested within LangGraph nodes)
LLM:               Claude claude-sonnet-4-20250514 (all agents + router)
Embeddings:        text-embedding-3-small (OpenAI) or Cohere
Vector Store:      Qdrant (self-hosted) or Pinecone
Cache/WM:          Redis 7
Checkpoint Store:  PostgreSQL 16
API Gateway:       FastAPI + WebSocket
Queue:             Celery + Redis (async tool execution)
Observability:     LangSmith + custom Prometheus metrics
Dashboard SDK:     React component (framework-agnostic overlay)
Deployment:        GKE (asia-south1) — 3 node autoscaling pool
Container:         Docker, Helm charts
```

---

## 13. IMPLEMENTATION ROADMAP

### Sprint 1 — Foundation (Week 1–2)
- [ ] LangGraph state schema + graph skeleton
- [ ] Intent router node (Claude + structured output)
- [ ] Tool registry with mock implementations
- [ ] Postgres checkpointer + Redis setup
- [ ] FastAPI gateway + WebSocket endpoint
- [ ] Dashboard overlay component (collapsed state only)

### Sprint 2 — Domain Crews (Week 3–5)
- [ ] Operations Crew (inventory + shipping tools)
- [ ] Finance Crew (PDF extractor + PO matching)
- [ ] Sales Crew (lead scoring + CRM write)
- [ ] HR Crew (policy RAG + calendar scheduling)
- [ ] HITL gate node + approval UI

### Sprint 3 — Intelligence Layer (Week 6–7)
- [ ] LTM memory pipeline (embed + store + retrieve)
- [ ] Proactive alert scheduler (cron sweeps)
- [ ] Parallel execution for multi-domain events
- [ ] Cross-domain signals (e.g., new large sale → trigger ops demand review)

### Sprint 4 — Production Hardening (Week 8–9)
- [ ] Error recovery + retry logic in graph
- [ ] LangSmith observability integration
- [ ] RBAC + audit trail
- [ ] Load testing (100 concurrent sessions)
- [ ] Client dashboard integration + UAT

---

## 14. MASTER BUILD PROMPT

Use this prompt to bootstrap the full system with any capable coding LLM:

---

```
You are building BizAgent — a production-grade, multi-domain AI agent system 
for business management. The architecture is a LangGraph orchestrator with 
CrewAI domain crews nested as nodes.

ARCHITECTURE:
- LangGraph StateGraph with BusinessState TypedDict handles all routing, 
  persistence (PostgresSaver), and HITL interrupts (interrupt_before=["hitl_gate"])
- 4 CrewAI Crews run inside LangGraph nodes: OperationsCrew, FinanceCrew, 
  SalesCrew, HRCrew
- Intent router uses Claude claude-sonnet-4-20250514 with JSON structured output to 
  classify and route each trigger
- All communication actions (email_send, payments, CRM deletes) are NEVER 
  executed directly — they go to hitl_queue and require human approval to resume
- Memory: Redis for working memory, Qdrant for LTM vectors, Postgres for audit log

DOMAIN CAPABILITIES:
1. Operations: inventory audit, reorder point alerts, shipping delay detection, 
   demand forecasting, supplier escalation drafts
2. Finance: PDF invoice extraction, 3-way PO matching, expense GL categorization, 
   payment queue builder (HITL-gated execution)
3. Sales: contact form lead ingestion, BANT scoring (0-100), ICP firmographic 
   matching, CRM record creation, hyper-personalized email draft (HITL-gated send)
4. HR: policy Q&A via RAG (Qdrant, HR handbook chunks), interview slot finding 
   and calendar invite draft, onboarding checklist orchestration

KEY CONSTRAINTS:
- interrupt_before=["hitl_gate"] — graph freezes before irreversible actions
- All agent LLM calls use model="claude-sonnet-4-20250514"
- Parallel execution via asyncio.gather for multi-domain events
- Tool calls are MCP-compatible with clear read/write/execute separation
- PII (employee data) is masked before being passed to LLM context

BUILD ORDER:
1. state.py — BusinessState TypedDict
2. tools/registry.py — All tool stubs with types
3. graph/router.py — Intent router node + routing function
4. crews/ops_crew.py — OperationsCrew with 3 agents + tasks
5. crews/finance_crew.py — FinanceCrew with 3 agents + tasks  
6. crews/sales_crew.py — SalesCrew with 4 agents + scoring model
7. crews/hr_crew.py — HRCrew with 3 agents + RAG pipeline
8. graph/nodes.py — All LangGraph node wrappers for each crew
9. graph/build.py — Full StateGraph with edges, conditionals, compile
10. gateway/main.py — FastAPI + WebSocket streaming endpoint
11. scheduler/cron.py — Proactive sweep scheduler
12. dashboard/BizAgentOverlay.tsx — React overlay component

For each file, implement fully — no placeholder comments. Use proper 
async/await patterns. Wrap all CrewAI crew.kickoff() calls in try/except 
with structured error return to state["error"]. Use Pydantic v2 for all 
tool input/output schemas.
```

---

*BizAgent Architecture Plan v1.0 — Harvy / BizAgent System*
