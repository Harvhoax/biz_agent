from typing import Optional

from langgraph.checkpoint.base import BaseCheckpointSaver
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph

from bizagent.graph.nodes import (
    action_executor_node,
    check_hitl_required,
    error_handler_node,
    finance_node,
    hitl_gate_node,
    hr_node,
    memory_writer_node,
    ops_node,
    parallel_merger_node,
    sales_node,
    synthesis_node,
)
from bizagent.graph.router import intent_router_node, route_to_domains
from bizagent.state import BusinessState


def build_bizagent_graph(
    checkpointer: Optional[BaseCheckpointSaver] = None,
) -> StateGraph:
    graph = StateGraph(BusinessState)

    graph.add_node("intent_router", intent_router_node)
    graph.add_node("ops_node", ops_node)
    graph.add_node("finance_node", finance_node)
    graph.add_node("sales_node", sales_node)
    graph.add_node("hr_node", hr_node)
    graph.add_node("parallel_merger", parallel_merger_node)
    graph.add_node("hitl_gate", hitl_gate_node)
    graph.add_node("action_executor", action_executor_node)
    graph.add_node("synthesis", synthesis_node)
    graph.add_node("memory_writer", memory_writer_node)
    graph.add_node("error_handler", error_handler_node)

    graph.add_edge(START, "intent_router")

    graph.add_conditional_edges(
        "intent_router",
        route_to_domains,
        {
            "ops_only": "ops_node",
            "finance_only": "finance_node",
            "sales_only": "sales_node",
            "hr_only": "hr_node",
            "multi_domain": "parallel_merger",
            "error": "error_handler",
        },
    )

    for domain_node in ["ops_node", "finance_node", "sales_node", "hr_node", "parallel_merger"]:
        graph.add_conditional_edges(
            domain_node,
            check_hitl_required,
            {"hitl_needed": "hitl_gate", "no_hitl": "synthesis"},
        )

    graph.add_edge("hitl_gate", "action_executor")
    graph.add_edge("action_executor", "synthesis")
    graph.add_edge("synthesis", "memory_writer")
    graph.add_edge("memory_writer", END)
    graph.add_edge("error_handler", "synthesis")

    effective_checkpointer = checkpointer if checkpointer is not None else MemorySaver()

    return graph.compile(
        checkpointer=effective_checkpointer,
        interrupt_before=["hitl_gate"],
    )
