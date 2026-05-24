from typing import Any

from crewai import Agent, Task

from bizagent.crews.base import BaseCrew


class OperationsCrew(BaseCrew):
    domain = "ops"

    def build_agents(self) -> list[Agent]:
        self.inventory_analyst = Agent(
            role="Inventory & Supply Chain Analyst",
            goal=(
                "Monitor real-time inventory levels, identify stock-out risks "
                "3-7 days in advance, and surface shipping bottlenecks before "
                "they impact fulfillment SLAs."
            ),
            backstory=(
                "You are a seasoned supply chain specialist with deep "
                "expertise in logistics networks and ERP systems. You think "
                "in terms of reorder points, safety stock, and OTIF metrics."
            ),
            tools=[
                self.tools["inventory_db"].to_langchain_tool(),
                self.tools["po_database"].to_langchain_tool(),
                self.tools["shipping_api"].to_langchain_tool(),
                self.tools["supplier_contact_db"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        self.logistics_coordinator = Agent(
            role="Logistics & Fulfillment Coordinator",
            goal=(
                "Identify shipment delays, reroute where possible, escalate "
                "critical delays to the human operator, and draft supplier "
                "communications when needed."
            ),
            backstory=(
                "You have managed last-mile and 3PL operations. You "
                "understand AWB tracking, POD reconciliation, and how "
                "to read between the lines of courier status codes."
            ),
            tools=[
                self.tools["shipping_api"].to_langchain_tool(),
                self.tools["supplier_contact_db"].to_langchain_tool(),
                self.tools["email_draft"].to_langchain_tool(),
                self.tools["escalation_tool"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        self.demand_forecaster = Agent(
            role="Demand Forecasting Specialist",
            goal=(
                "Analyze sales velocity, seasonal trends, and upcoming "
                "campaigns to produce 30/60/90-day demand forecasts and "
                "recommend purchase quantities."
            ),
            backstory=(
                "You combine statistical models (moving averages, "
                "exponential smoothing) with business reasoning to explain "
                "forecast drivers in plain business language."
            ),
            tools=[
                self.tools["sales_history_db"].to_langchain_tool(),
                self.tools["calendar_api"].to_langchain_tool(),
                self.tools["analytics_engine"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        return [self.inventory_analyst, self.logistics_coordinator, self.demand_forecaster]

    def build_tasks(self, task_description: str, context: dict) -> list[Task]:
        ctx_str = str(context)[:3000]

        stock_audit = Task(
            description=f"""
Perform a full inventory audit given the following context.

Context: {ctx_str}
Task: {task_description}

Specifically:
1. Pull current stock levels for all SKUs below or approaching reorder point
2. Check last 7-day sales velocity for each flagged SKU
3. Check inbound PO status — are restocks already in transit?
4. Identify any SKUs with zero movement (dead stock risk)

Output: Structured summary with flagged SKUs, criticality levels, and recommended actions.
""",
            agent=self.inventory_analyst,
            expected_output="Structured inventory audit report with flagged_skus, criticality_level, recommended_actions",
        )

        shipping_check = Task(
            description="""
Check all open shipments for delays.
1. Pull all shipments with status != 'Delivered' older than expected delivery
2. Categorize: Minor delay (<2 days), Significant (2-5 days), Critical (>5 days)
3. For critical delays: draft a supplier/carrier escalation message
4. Identify systemic bottlenecks (same city, same carrier, same route)

Output: delay_report with escalation drafts.
""",
            agent=self.logistics_coordinator,
            context=[stock_audit],
            expected_output="Delay report with escalation drafts",
        )

        forecast = Task(
            description="""
Based on the stock audit, generate demand forecasts for flagged SKUs.
1. Pull 90-day sales history
2. Identify upcoming events (sales campaigns, holidays) from calendar
3. Produce 30-day demand forecast with confidence interval
4. Recommend reorder quantities and timing

Output: forecast_report with purchase recommendations.
""",
            agent=self.demand_forecaster,
            context=[stock_audit],
            expected_output="Demand forecast with reorder recommendations",
        )

        return [stock_audit, shipping_check, forecast]
