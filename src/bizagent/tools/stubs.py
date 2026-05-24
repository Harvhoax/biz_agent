from dataclasses import dataclass, field
from typing import Any

from bizagent.tools.base import BaseTool, ToolPermission


@dataclass
class MockTool(BaseTool):
    mock_response: dict[str, Any] = field(default_factory=lambda: {"output": "mock stub response"})

    async def execute(self, **kwargs: Any) -> dict[str, Any]:
        return self.mock_response


MOCK_TOOL_MAP: dict[str, MockTool] = {}


def _build_mock_tools() -> dict[str, MockTool]:
    tools = {}

    def mk(name: str, description: str, permissions: list[str], hitl: bool = False, response: dict | None = None):
        tools[name] = MockTool(
            name=name,
            description=description,
            permissions=[ToolPermission(p) for p in permissions],
            requires_hitl=hitl,
            mock_response=response or {"output": f"[{name}] stub response"},
        )

    # ── ERP / Data Sources ──────────────────────────────────────
    mk("inventory_db", "Mock inventory database", ["read", "write"])
    mk("po_database", "Mock purchase order database", ["read"])
    mk("supplier_contact_db", "Mock supplier contacts", ["read"])

    # ── Accounting ──────────────────────────────────────────────
    mk("transaction_db", "Mock transaction database", ["read"])
    mk("accounting_system", "Mock accounting system", ["read", "write"], hitl=True)
    mk("bank_feed", "Mock bank transaction feed", ["read"])
    mk("vendor_terms_db", "Mock vendor payment terms", ["read"])

    # ── CRM ─────────────────────────────────────────────────────
    mk("crm_read", "Mock CRM read access", ["read"])
    mk("crm_write", "Mock CRM write access", ["write"])
    mk("crm_delete", "Mock CRM delete", ["write"], hitl=True)
    mk("sales_history_db", "Mock historical sales data", ["read"])
    mk("company_db", "Mock company profiles", ["read"])
    mk("historical_deals_db", "Mock historical deals", ["read"])

    # ── HRIS ────────────────────────────────────────────────────
    mk("hr_system_read", "Mock HR system read", ["read"])
    mk("hr_system_write", "Mock HR system write", ["write"], hitl=True)

    # ── External APIs ───────────────────────────────────────────
    mk("shipping_api", "Mock shipping tracking API", ["read", "execute"])
    mk("gst_validator", "Mock GST validator", ["read"])
    mk("calendar_api", "Mock Google Calendar API", ["read", "write"])
    mk("video_conf_api", "Mock video conferencing API", ["execute"])
    mk("linkedin_scraper", "Mock LinkedIn enrichment", ["read"])
    mk("web_search", "Mock web search", ["read"])

    # ── Document Processing ─────────────────────────────────────
    mk("pdf_extractor", "Mock PDF text extractor", ["read"])
    mk("ocr_engine", "Mock OCR engine", ["read"])

    # ── Communication (HITL-gated) ──────────────────────────────
    mk("email_draft", "Mock email draft creator", ["write"])
    mk("email_send", "Mock email sender", ["execute"], hitl=True)

    # ── AI/ML ───────────────────────────────────────────────────
    mk("scoring_engine", "Mock lead scoring engine", ["read"])
    mk("analytics_engine", "Mock demand forecasting", ["read"])
    mk("policy_rag", "Mock HR policy RAG retriever", ["read"])

    # ── Internal ────────────────────────────────────────────────
    mk("task_scheduler", "Mock task scheduler", ["write"])
    mk("it_ticketing", "Mock IT ticketing system", ["write"])
    mk("escalation_tool", "Mock escalation tool", ["execute"])

    # ── Config / Knowledge ──────────────────────────────────────
    mk("icp_config", "Mock ICP configuration", ["read"])
    mk("product_knowledge_base", "Mock product knowledge base", ["read"])
    mk("policy_docs", "Mock finance policy documents", ["read"])

    return tools


def get_mock_tools() -> dict[str, MockTool]:
    global MOCK_TOOL_MAP
    if not MOCK_TOOL_MAP:
        MOCK_TOOL_MAP = _build_mock_tools()
    return MOCK_TOOL_MAP
