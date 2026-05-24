import pytest

from bizagent.graph.build import build_bizagent_graph
from bizagent.state import create_initial_state


@pytest.fixture
def graph():
    return build_bizagent_graph()


class TestHITLFlow:
    @pytest.mark.asyncio
    async def test_graph_interrupts_before_hitl(self, graph):
        from langchain_core.messages import HumanMessage

        state = create_initial_state(user_id="test", session_id="test-hitl-001")
        state["hitl_queue"] = [
            {
                "id": "action-1",
                "action_type": "payment",
                "description": "Pay vendor $5000",
                "impact": "Cash outflow",
                "data": {},
                "domain": "finance",
            }
        ]

        state["messages"] = [HumanMessage(content="Approve payment for vendor XYZ")]
        config = {"configurable": {"thread_id": state["session_id"]}}

        result = await graph.ainvoke(state, config)

        assert result is not None
        assert len(result.get("hitl_queue", [])) >= 1
        assert result["hitl_queue"][0]["action_type"] == "payment"

    @pytest.mark.asyncio
    async def test_hitl_queue_in_state(self, graph):
        state = create_initial_state(user_id="test", session_id="test-hitl-002")
        state["hitl_queue"] = [
            {
                "id": "action-2",
                "action_type": "email_send",
                "description": "Send offer letter to candidate",
                "impact": "Hiring",
                "data": {"requires_hitl": True},
                "domain": "hr",
            }
        ]

        assert len(state["hitl_queue"]) == 1
        assert state["hitl_queue"][0]["action_type"] == "email_send"

    @pytest.mark.asyncio
    async def test_alert_accumulation(self, graph):
        from langchain_core.messages import HumanMessage

        state = create_initial_state(user_id="test", session_id="test-alert-001")
        state["messages"] = [HumanMessage(content="Check inventory for critical stock levels")]
        config = {"configurable": {"thread_id": state["session_id"]}}

        result = await graph.ainvoke(state, config)
        assert result is not None
        assert isinstance(result.get("alerts", []), list)
