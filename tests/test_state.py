from bizagent.state import BusinessState, create_initial_state


def test_create_initial_state_defaults():
    state = create_initial_state()

    assert state["trigger_source"] == "user_query"
    assert state["active_domains"] == []
    assert state["intent"] == ""
    assert state["priority"] == "low"
    assert state["messages"] == []
    assert state["user_id"] == "default_user"
    assert len(state["session_id"]) > 0
    assert state["ops_output"] is None
    assert state["finance_output"] is None
    assert state["sales_output"] is None
    assert state["hr_output"] is None
    assert state["alerts"] == []
    assert state["hitl_queue"] == []
    assert state["ltm_context"] is None
    assert state["audit_trail"] == []
    assert state["error"] is None
    assert state["retry_count"] == 0
    assert state["final_response"] is None


def test_create_initial_state_custom():
    state = create_initial_state(
        user_id="user-123",
        session_id="custom-session",
        trigger_source="scheduled",
    )

    assert state["user_id"] == "user-123"
    assert state["session_id"] == "custom-session"
    assert state["trigger_source"] == "scheduled"


def test_annotated_add_operations():
    state = create_initial_state()
    assert state["alerts"] == []
    assert state["hitl_queue"] == []
    assert state["audit_trail"] == []
