import pytest

from bizagent.graph.router import (
    ROUTING_MAP,
    RouterOutput,
    _extract_json,
    _parse_router_output,
    route_to_domains,
)
from bizagent.state import BusinessState, create_initial_state


class TestJsonExtraction:
    def test_extracts_json_from_text(self):
        raw = '{"intent": "test", "active_domains": ["ops"]}'
        assert _extract_json(raw) == raw

    def test_extracts_json_from_code_block(self):
        raw = '```json\n{"intent": "test"}\n```'
        result = _extract_json(raw)
        assert "intent" in result
        assert "test" in result

    def test_returns_original_if_no_json(self):
        assert _extract_json("plain text") == "plain text"


class TestRouterOutputParsing:
    def test_parses_valid_output(self):
        raw = json.dumps({
            "intent": "Check inventory levels",
            "active_domains": ["ops"],
            "priority": "high",
            "parallel_execution": False,
            "domain_tasks": {"ops": "Audit inventory", "finance": None, "sales": None, "hr": None},
            "requires_hitl": False,
            "estimated_irreversible_actions": [],
        })
        result = _parse_router_output(raw)
        assert result.intent == "Check inventory levels"
        assert result.active_domains == ["ops"]
        assert result.priority == "high"
        assert result.parallel_execution is False
        assert result.requires_hitl is False

    def test_filters_invalid_domains(self):
        raw = json.dumps({
            "intent": "Test",
            "active_domains": ["ops", "bogus", "finance"],
            "priority": "medium",
            "parallel_execution": False,
            "domain_tasks": {},
            "requires_hitl": False,
            "estimated_irreversible_actions": [],
        })
        result = _parse_router_output(raw)
        assert result.active_domains == ["ops", "finance"]

    def test_defaults_for_missing_fields(self):
        raw = '{"intent": "minimal test"}'
        result = _parse_router_output(raw)
        assert result.intent == "minimal test"
        assert result.active_domains == []
        assert result.priority == "low"
        assert result.parallel_execution is False
        assert result.requires_hitl is False

    def test_raises_on_invalid_json(self):
        with pytest.raises(ValueError):
            _parse_router_output("not json at all {broken")


class TestRoutingFunction:
    def test_route_single_ops(self):
        state = create_initial_state()
        state["active_domains"] = ["ops"]
        state["error"] = None
        assert route_to_domains(state) == "ops_only"

    def test_route_single_finance(self):
        state = create_initial_state()
        state["active_domains"] = ["finance"]
        state["error"] = None
        assert route_to_domains(state) == "finance_only"

    def test_route_multi_domain(self):
        state = create_initial_state()
        state["active_domains"] = ["ops", "sales"]
        state["error"] = None
        assert route_to_domains(state) == "multi_domain"

    def test_route_error_when_state_has_error(self):
        state = create_initial_state()
        state["error"] = "Something went wrong"
        assert route_to_domains(state) == "error"

    def test_route_error_when_no_domains(self):
        state = create_initial_state()
        state["active_domains"] = []
        state["error"] = None
        assert route_to_domains(state) == "error"


import json
