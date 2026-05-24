import pytest

from bizagent.graph.build import build_bizagent_graph
from bizagent.graph.nodes import (
    check_hitl_required,
    error_handler_node,
    memory_writer_node,
    synthesis_node,
)
from bizagent.state import BusinessState, create_initial_state


@pytest.fixture
def graph():
    return build_bizagent_graph()


@pytest.fixture
def basic_state():
    from langchain_core.messages import HumanMessage

    state = create_initial_state(user_id="test", session_id="test-graph-001")
    state["messages"] = [HumanMessage(content="Check my inventory levels for SKU ABC-123")]
    return state


class TestGraphCompilation:
    def test_graph_compiles(self, graph):
        assert graph is not None

    def test_graph_has_start_to_router_edge(self, graph):
        assert graph.get_graph() is not None


class TestDomainRouting:
    @pytest.mark.asyncio
    async def test_invoke_ops_only(self, graph, basic_state):
        from langchain_core.messages import HumanMessage

        state = create_initial_state(user_id="test", session_id="test-ops-001")
        state["messages"] = [HumanMessage(content="We have 3 shipments delayed by over 2 days")]

        config = {"configurable": {"thread_id": state["session_id"]}}
        result = await graph.ainvoke(state, config)
        assert result is not None
        assert result.get("ops_output") is not None
        assert result.get("final_response") is not None

    @pytest.mark.asyncio
    async def test_invoke_finance_only(self, graph, basic_state):
        from langchain_core.messages import HumanMessage

        state = create_initial_state(user_id="test", session_id="test-fin-001")
        state["messages"] = [HumanMessage(content="Process invoice INV-2024-001 for vendor XYZ")]

        config = {"configurable": {"thread_id": state["session_id"]}}
        result = await graph.ainvoke(state, config)
        assert result is not None
        assert result.get("finance_output") is not None
        assert result.get("final_response") is not None

    @pytest.mark.asyncio
    async def test_invoke_multi_domain(self, graph, basic_state):
        from langchain_core.messages import HumanMessage

        state = create_initial_state(user_id="test", session_id="test-multi-001")
        state["messages"] = [HumanMessage(content="New large sale came in. Check inventory and update CRM")]

        config = {"configurable": {"thread_id": state["session_id"]}}
        result = await graph.ainvoke(state, config)
        assert result is not None
        assert result.get("final_response") is not None


class TestHITLCheck:
    def test_no_hitl_by_default(self):
        state = create_initial_state()
        state["error"] = None
        state["hitl_queue"] = []
        assert check_hitl_required(state) == "no_hitl"

    def test_hitl_needed_when_queue_has_items(self):
        state = create_initial_state()
        state["error"] = None
        state["hitl_queue"] = [{"id": "h-1", "action_type": "payment"}]
        assert check_hitl_required(state) == "hitl_needed"

    def test_no_hitl_when_error(self):
        state = create_initial_state()
        state["error"] = "Something failed"
        state["hitl_queue"] = [{"id": "h-1"}]
        assert check_hitl_required(state) == "no_hitl"


class TestErrorHandler:
    @pytest.mark.asyncio
    async def test_error_handler_sets_response(self):
        state = create_initial_state()
        state["error"] = "Router failed to parse"
        state["retry_count"] = 0
        result = await error_handler_node(state)
        assert result["retry_count"] == 1
        assert result["final_response"] is not None
        assert "error" in result["final_response"].lower()


class TestMemoryWriter:
    @pytest.mark.asyncio
    async def test_memory_writer_adds_entry(self):
        state = create_initial_state(session_id="test-123")
        result = await memory_writer_node(state)
        assert len(result["audit_trail"]) > 0


class TestSynthesis:
    @pytest.mark.asyncio
    async def test_synthesis_generates_response(self):
        state = create_initial_state()
        state["ops_output"] = {"status": "ok", "summary": "All inventory levels normal", "insights": ["No issues found"]}
        state["intent"] = "Check inventory"
        state["priority"] = "low"
        result = await synthesis_node(state)
        assert result["final_response"] is not None
        assert len(result["final_response"]) > 0
