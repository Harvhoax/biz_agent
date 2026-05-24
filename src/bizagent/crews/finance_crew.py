from typing import Any

from crewai import Agent, Task

from bizagent.crews.base import BaseCrew


class FinanceCrew(BaseCrew):
    domain = "finance"

    def build_agents(self) -> list[Agent]:
        self.invoice_processor = Agent(
            role="Accounts Payable Specialist",
            goal=(
                "Extract structured data from invoices, validate against "
                "purchase orders, flag discrepancies, and prepare clean "
                "data for payment processing."
            ),
            backstory=(
                "You are a meticulous AP specialist trained on GST invoice "
                "formats, TDS requirements, and vendor compliance. You catch "
                "3-way match failures before they become payment disputes."
            ),
            tools=[
                self.tools["pdf_extractor"].to_langchain_tool(),
                self.tools["ocr_engine"].to_langchain_tool(),
                self.tools["po_database"].to_langchain_tool(),
                self.tools["gst_validator"].to_langchain_tool(),
                self.tools["accounting_system"].to_langchain_tool(),
                self.tools["vendor_terms_db"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        self.expense_categorizer = Agent(
            role="Financial Controller & Expense Analyst",
            goal=(
                "Categorize all incoming transactions to the correct GL codes, "
                "cost centers, and tax categories. Flag anomalies, duplicate "
                "payments, and policy violations."
            ),
            backstory=(
                "You think like a CFO — every expense is either an "
                "investment or a waste. You know the chart of accounts "
                "intimately and can spot a miscategorized item instantly."
            ),
            tools=[
                self.tools["accounting_system"].to_langchain_tool(),
                self.tools["transaction_db"].to_langchain_tool(),
                self.tools["policy_docs"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        self.payment_scheduler = Agent(
            role="Treasury & Payment Operations Manager",
            goal=(
                "Build an optimal payment queue that maximizes early-payment "
                "discounts, avoids late payment penalties, and maintains healthy "
                "cash flow. All payment actions go to HITL queue."
            ),
            backstory=(
                "You manage working capital like a chess game — timing "
                "payments to capture 2/10 Net 30 discounts while keeping "
                "enough runway. You never initiate a payment; you only "
                "recommend and queue."
            ),
            tools=[
                self.tools["accounting_system"].to_langchain_tool(),
                self.tools["bank_feed"].to_langchain_tool(),
                self.tools["vendor_terms_db"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        return [self.invoice_processor, self.expense_categorizer, self.payment_scheduler]

    def build_tasks(self, task_description: str, context: dict) -> list[Task]:
        ctx_str = str(context)[:3000]

        invoice_task = Task(
            description=f"""
Process incoming invoices.

Context: {ctx_str}
Task: {task_description}

For each invoice:
1. Extract: vendor, invoice_number, date, line_items, GST_breakdown, total
2. Match against open POs — check quantity, rate, and vendor
3. Flag: price variance >5%, quantity mismatch, missing PO reference
4. Validate GST numbers against GST portal (if connected)

Output: matched vs unmatched invoices with discrepancy details.
""",
            agent=self.invoice_processor,
            expected_output="Invoice processing report with match status",
        )

        categorization_task = Task(
            description="""
For all matched invoices and recent bank transactions:
1. Assign GL code, cost center, and tax category
2. Flag any amount >threshold or new vendor (anomaly check)
3. Check for duplicate invoices (same vendor + amount within 3 days)
4. Identify policy violations (e.g., expense category limits)

Output: categorized transaction list with flags.
""",
            agent=self.expense_categorizer,
            context=[invoice_task],
            expected_output="Categorized transactions with anomaly flags",
        )

        payment_task = Task(
            description="""
Build payment queue for HITL approval:
1. Prioritize by: due date, early payment discount, vendor relationship score
2. Calculate cash impact for each payment scenario
3. Group payments by bank/method for batch efficiency
4. Flag any vendor with overdue payments (relationship risk)

Output: ordered payment queue for human approval — DO NOT execute.
""",
            agent=self.payment_scheduler,
            context=[invoice_task, categorization_task],
            expected_output="Prioritized payment queue (pending human approval)",
        )

        return [invoice_task, categorization_task, payment_task]
