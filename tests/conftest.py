import pytest
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel

from bizagent.llm.client import get_llm
from bizagent.state import BusinessState, create_initial_state
from bizagent.tools.stubs import get_mock_tools


@pytest.fixture
def sample_state() -> BusinessState:
    return create_initial_state(user_id="test_user", session_id="test-session-001")


@pytest.fixture
def mock_tools() -> dict:
    return get_mock_tools()


@pytest.fixture
def state_with_query() -> BusinessState:
    state = create_initial_state(user_id="test_user", session_id="test-session-query")
    from langchain_core.messages import HumanMessage

    state["messages"] = [HumanMessage(content="We have 3 shipments delayed by over 2 days. Check inventory and shipping status.")]
    state["trigger_source"] = "user_query"
    return state


@pytest.fixture(autouse=True)
def mock_llm(mocker):
    """Replace get_llm with a fake LLM that returns deterministic responses, so tests run without API keys."""
    fake_router_response = """{
        "intent": "Check inventory and shipping status for delayed shipments",
        "active_domains": ["ops"],
        "priority": "high",
        "parallel_execution": false,
        "domain_tasks": {
            "ops": "Audit inventory for all SKUs and check shipping delays",
            "finance": null,
            "sales": null,
            "hr": null
        },
        "requires_hitl": false,
        "estimated_irreversible_actions": []
    }"""

    fake_domain_response = """```json
{
    "status": "ok",
    "summary": "Analysis complete for this domain",
    "insights": ["Key insight 1", "Key insight 2"]
}
```"""

    fake_finance_router = """{
        "intent": "Process invoice and categorize expenses",
        "active_domains": ["finance"],
        "priority": "medium",
        "parallel_execution": false,
        "domain_tasks": {
            "ops": null,
            "finance": "Process and validate invoice INV-2024-001",
            "sales": null,
            "hr": null
        },
        "requires_hitl": false,
        "estimated_irreversible_actions": []
    }"""

    fake_hr_router = """{
        "intent": "HR policy question",
        "active_domains": ["hr"],
        "priority": "low",
        "parallel_execution": false,
        "domain_tasks": {
            "ops": null,
            "finance": null,
            "sales": null,
            "hr": "Answer policy question"
        },
        "requires_hitl": false,
        "estimated_irreversible_actions": []
    }"""

    fake_multi_router = """{
        "intent": "New sale requires inventory check and CRM update",
        "active_domains": ["ops", "sales"],
        "priority": "high",
        "parallel_execution": true,
        "domain_tasks": {
            "ops": "Check inventory for fulfillment capacity",
            "finance": null,
            "sales": "Update CRM with new deal",
            "hr": null
        },
        "requires_hitl": false,
        "estimated_irreversible_actions": []
    }"""

    fake_synthesis = """## Executive Summary
The bizagent analysis has been completed successfully across all active domains.

### Key Findings
- Operations: All systems normal
- No critical alerts at this time

### Recommended Actions
- Continue monitoring as usual"""

    class FakeLLM(GenericFakeChatModel):
        def invoke(self, input, config=None, **kwargs):
            content_str = ""
            if isinstance(input, str):
                content_str = input
            elif hasattr(input, "content"):
                content_str = input.content
            elif isinstance(input, list):
                for msg in reversed(input):
                    if hasattr(msg, "content") and msg.content:
                        content_str = str(msg.content)
                        break
                    elif isinstance(msg, dict) and msg.get("content"):
                        content_str = str(msg["content"])
                        break
                    elif isinstance(msg, str):
                        content_str = msg
                        break

            content_lower = content_str.lower()

            if "BizAgent synthesizer" in content_str:
                response_text = fake_synthesis
            elif "BAU-Domain Agent" in content_str:
                response_text = fake_domain_response
            elif "inventory and shipping" in content_lower or "shipments delayed" in content_lower or "inventory levels" in content_lower:
                response_text = fake_router_response
            elif "large sale" in content_lower or "crm" in content_lower:
                response_text = fake_multi_router
            elif "invoice" in content_lower:
                response_text = fake_finance_router
            elif "policy" in content_lower or "leave" in content_lower:
                response_text = fake_hr_router
            else:
                response_text = fake_router_response

            from langchain_core.messages import AIMessage
            return AIMessage(content=response_text)

    fake = FakeLLM(messages=iter([]))
    mocker.patch("bizagent.llm.client.get_llm", return_value=fake)
    mocker.patch("bizagent.graph.router.get_llm", return_value=fake)
    mocker.patch("bizagent.graph.nodes.get_llm", return_value=fake)
    mocker.patch("bizagent.crews.base.get_llm", return_value=fake)
    return fake
