from typing import Any

from crewai import Agent, Task

from bizagent.crews.base import BaseCrew

SCORING_WEIGHTS = {
    "budget_indicated": 25,
    "authority_level": 20,
    "need_urgency": 20,
    "timeline_stated": 15,
    "company_size_fit": 10,
    "industry_fit": 10,
    "page_depth": 5,
    "inbound_vs_outbound": -5,
}

SCORING_ROUTING = {
    (80, 100): "Hot — immediate personal reply + AE assigned",
    (50, 79): "Warm — personalized email + SDR follow-up task",
    (20, 49): "Nurture — drip sequence enrollment",
    (0, 19): "Disqualified — polite decline template",
}


def score_lead(stats: dict) -> int:
    total = 0
    for key, weight in SCORING_WEIGHTS.items():
        value = stats.get(key, 0)
        total += min(int(value), weight if weight > 0 else 0)
    return max(0, min(100, total))


def score_to_label(score: int) -> str:
    for (low, high), label in SCORING_ROUTING.items():
        if low <= score <= high:
            return label
    return "Unscored"


class SalesCrew(BaseCrew):
    domain = "sales"

    def build_agents(self) -> list[Agent]:
        self.lead_researcher = Agent(
            role="Lead Intelligence & Enrichment Specialist",
            goal=(
                "Take raw lead data from contact forms, enrich with "
                "public signals, and produce a comprehensive lead profile "
                "with verified contact details and company context."
            ),
            backstory=(
                "You are a B2B intelligence analyst. You know how to "
                "read between the lines of a contact form — job title "
                "signals authority, company size signals deal size, "
                "industry signals pain points. You enrich first, score second."
            ),
            tools=[
                self.tools["web_search"].to_langchain_tool(),
                self.tools["linkedin_scraper"].to_langchain_tool(),
                self.tools["company_db"].to_langchain_tool(),
                self.tools["crm_read"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        self.lead_scorer = Agent(
            role="Sales Qualification & ICP Analyst",
            goal=(
                "Score leads against the Ideal Customer Profile (ICP) using "
                "BANT framework (Budget, Authority, Need, Timeline) plus "
                "firmographic fit. Produce a numerical score and recommended "
                "next action."
            ),
            backstory=(
                "You have closed hundreds of deals and lost more. You "
                "know that fast, accurate qualification is the highest-"
                "leverage sales activity. You score dispassionately."
            ),
            tools=[
                self.tools["icp_config"].to_langchain_tool(),
                self.tools["historical_deals_db"].to_langchain_tool(),
                self.tools["scoring_engine"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        self.outreach_writer = Agent(
            role="Personalized Outreach & Communication Specialist",
            goal=(
                "Draft hyper-personalized first-touch emails that reference "
                "the lead's specific context, company pain points, and how "
                "the product solves their exact problem. Never generic."
            ),
            backstory=(
                "You are a copywriter who has read every email by "
                "great salespeople. Your emails feel like they were "
                "written by someone who spent an hour researching the "
                "recipient — because you did."
            ),
            tools=[
                self.tools["crm_read"].to_langchain_tool(),
                self.tools["email_draft"].to_langchain_tool(),
                self.tools["product_knowledge_base"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        self.crm_updater = Agent(
            role="CRM Data Quality & Pipeline Manager",
            goal=(
                "Keep the CRM as a source of truth. Update contact records, "
                "create deals, assign pipeline stages, set follow-up tasks, "
                "and tag leads accurately. Zero duplicate records."
            ),
            backstory=(
                "You are obsessive about data hygiene. A messy CRM "
                "costs deals. You deduplicate, merge, tag, and annotate "
                "with surgical precision."
            ),
            tools=[
                self.tools["crm_write"].to_langchain_tool(),
                self.tools["crm_read"].to_langchain_tool(),
                self.tools["task_scheduler"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        return [
            self.lead_researcher,
            self.lead_scorer,
            self.outreach_writer,
            self.crm_updater,
        ]

    def build_tasks(self, task_description: str, context: dict) -> list[Task]:
        ctx_str = str(context)[:3000]

        research_task = Task(
            description=f"""
Take raw lead data and enrich it.

Context: {ctx_str}
Task: {task_description}

1. Extract all available lead information from the input
2. Search public sources (LinkedIn, company website, Crunchbase) for enrichment
3. Build company profile: size, industry, recent funding/news, tech stack
4. Build contact profile: verified email, title, seniority, decision authority
5. Identify any social signals (job change, funding announcement, hiring)

Output: enriched lead profile with all discovered data.
""",
            agent=self.lead_researcher,
            expected_output="Comprehensive enriched lead profile",
        )

        scoring_task = Task(
            description=f"""
Score the enriched lead against ICP.

Scoring weights: {SCORING_WEIGHTS}

BANT Framework:
- Budget: Has the lead indicated budget or does company revenue suggest capacity?
- Authority: C-suite (20pts), VP/Director (15pts), Manager (8pts), IC (3pts)
- Need: Is a specific pain point mentioned that the product addresses?
- Timeline: Is there a stated implementation timeline?

Firmographic fit:
- Company size matches ICP employee range (10pts)
- Industry matches target verticals (10pts)

Engagement signals:
- Pricing page viewed (5pts), blog reads (1pt)
- Inbound vs outbound: inbound bonus, outbound penalty

Output: numerical score 0-100 plus routing label and next action.
""",
            agent=self.lead_scorer,
            context=[research_task],
            expected_output="Lead score with BANT breakdown and routing recommendation",
        )

        outreach_task = Task(
            description="""
For leads scored Hot (80-100) or Warm (50-79):
1. Review the full enriched profile and ICP analysis
2. Identify the lead's specific pain point and how product solves it
3. Draft a hyper-personalized first-touch email:
   - The hook: reference a specific detail about them or their company
   - The value prop: tie product features to their exact problem
   - The CTA: one clear, low-friction next step
4. Include suggested subject line and follow-up timing

Output: personalized outreach draft (not sent — goes to HITL).
""",
            agent=self.outreach_writer,
            context=[research_task, scoring_task],
            expected_output="Personalized outreach email draft for HITL approval",
        )

        crm_task = Task(
            description="""
Sync enriched lead data to CRM:
1. Check for duplicate contacts/companies
2. Create or update contact record with enriched data
3. Create deal if lead score > 50, assign pipeline stage
4. Set follow-up task for SDR based on score routing
5. Tag lead with ICP fit, score, and enrichment date

Output: CRM sync confirmation with new/updated record IDs.
""",
            agent=self.crm_updater,
            context=[research_task, scoring_task],
            expected_output="CRM sync confirmation with record details",
        )

        return [research_task, scoring_task, outreach_task, crm_task]
