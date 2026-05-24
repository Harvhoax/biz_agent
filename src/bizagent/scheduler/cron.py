from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

SCHEDULED_SWEEPS: list[dict] = [
    {
        "name": "ops_inventory_reorder_check",
        "domain": "ops",
        "cron": "0 8 * * *",
        "trigger_text": "Check all inventory reorder points and flag SKUs below safety stock",
        "priority": "high",
    },
    {
        "name": "ops_shipping_delay_scan",
        "domain": "ops",
        "cron": "0 */4 * * *",
        "trigger_text": "Scan open shipments for delays beyond expected delivery date",
        "priority": "medium",
    },
    {
        "name": "finance_ap_aging_report",
        "domain": "finance",
        "cron": "0 9 * * 1",
        "trigger_text": "Generate weekly AP aging report and flag overdue payables",
        "priority": "medium",
    },
    {
        "name": "finance_invoice_scan",
        "domain": "finance",
        "cron": "0 */1 * * *",
        "trigger_text": "Scan email inbox for new invoices and process them",
        "priority": "high",
    },
    {
        "name": "finance_upcoming_payments",
        "domain": "finance",
        "cron": "0 10 * * *",
        "trigger_text": "Check payments due in the next 5 days and build payment queue",
        "priority": "high",
    },
    {
        "name": "sales_new_leads_check",
        "domain": "sales",
        "cron": "0 8 * * *",
        "trigger_text": "Check new contact form submissions and score incoming leads",
        "priority": "medium",
    },
    {
        "name": "sales_stale_deal_audit",
        "domain": "sales",
        "cron": "0 14 * * *",
        "trigger_text": "Pipeline stale deal audit — flag deals with no activity >14 days",
        "priority": "medium",
    },
    {
        "name": "hr_pending_interviews",
        "domain": "hr",
        "cron": "0 9 * * 1",
        "trigger_text": "Check pending interview schedules and flag unscheduled candidates",
        "priority": "low",
    },
    {
        "name": "hr_headcount_summary",
        "domain": "hr",
        "cron": "0 17 * * 5",
        "trigger_text": "Weekly headcount and open roles summary for leadership review",
        "priority": "low",
    },
]


def build_scheduler(graph, episodic_memory) -> AsyncIOScheduler:
    scheduler = AsyncIOScheduler()

    for sweep in SCHEDULED_SWEEPS:
        async def _make_sweep_job(sweep_info=sweep):
            from bizagent.state import create_initial_state
            from langchain_core.messages import HumanMessage

            state = create_initial_state(
                user_id="scheduler",
                trigger_source="scheduled",
            )
            state["messages"] = [HumanMessage(content=sweep_info["trigger_text"])]

            config = {"configurable": {"thread_id": state["session_id"]}}

            try:
                result = await graph.ainvoke(state, config)

                await episodic_memory.log(
                    session_id=state["session_id"],
                    user_id="scheduler",
                    event_type="scheduled_sweep",
                    node="scheduler",
                    status="ok" if result.get("error") is None else "error",
                    data={
                        "sweep_name": sweep_info["name"],
                        "domain": sweep_info["domain"],
                        "alerts_count": len(result.get("alerts", [])),
                        "hitl_count": len(result.get("hitl_queue", [])),
                    },
                    error=result.get("error"),
                )
            except Exception as e:
                await episodic_memory.log(
                    session_id=state["session_id"],
                    user_id="scheduler",
                    event_type="scheduled_sweep",
                    node="scheduler",
                    status="error",
                    data={"sweep_name": sweep_info["name"]},
                    error=str(e),
                )

        scheduler.add_job(
            _make_sweep_job,
            trigger=CronTrigger.from_crontab(sweep["cron"]),
            id=sweep["name"],
            name=sweep["name"],
            replace_existing=True,
        )

    return scheduler
