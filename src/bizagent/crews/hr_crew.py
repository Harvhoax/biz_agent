from typing import Any

from crewai import Agent, Task

from bizagent.crews.base import BaseCrew


class HRCrew(BaseCrew):
    domain = "hr"

    def build_agents(self) -> list[Agent]:
        self.policy_advisor = Agent(
            role="HR Policy & Compliance Advisor",
            goal=(
                "Answer employee questions about company policy accurately "
                "and empathetically, citing the exact policy section. "
                "Escalate ambiguous edge cases to HR Manager."
            ),
            backstory=(
                "You are a knowledgeable HR generalist who has memorized "
                "the employee handbook but delivers answers with warmth, "
                "not legalese. You know when to answer directly and when "
                "to say 'let me connect you with the HR team'."
            ),
            tools=[
                self.tools["policy_rag"].to_langchain_tool(),
                self.tools["hr_system_read"].to_langchain_tool(),
                self.tools["escalation_tool"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        self.interview_coordinator = Agent(
            role="Talent Acquisition & Scheduling Coordinator",
            goal=(
                "Coordinate interview schedules across candidates, "
                "interviewers, and hiring managers. Find optimal slots, "
                "send calendar invites (HITL-gated), and manage reschedule "
                "requests without human intervention where possible."
            ),
            backstory=(
                "You are a scheduling wizard who treats every candidate's "
                "time as precious. You read calendar availability, "
                "propose slots, handle timezone math, and draft "
                "professional interview confirmation emails."
            ),
            tools=[
                self.tools["calendar_api"].to_langchain_tool(),
                self.tools["hr_system_read"].to_langchain_tool(),
                self.tools["email_draft"].to_langchain_tool(),
                self.tools["video_conf_api"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        self.onboarding_coordinator = Agent(
            role="Employee Onboarding & Lifecycle Manager",
            goal=(
                "Orchestrate the end-to-end onboarding checklist for new "
                "hires: IT provisioning requests, document collection, "
                "buddy assignment, first-week schedule creation."
            ),
            backstory=(
                "You know that the first 30 days define an employee's "
                "tenure. You run onboarding like a product launch — "
                "every task has an owner and a deadline."
            ),
            tools=[
                self.tools["hr_system_write"].to_langchain_tool(),
                self.tools["task_scheduler"].to_langchain_tool(),
                self.tools["it_ticketing"].to_langchain_tool(),
                self.tools["email_draft"].to_langchain_tool(),
            ],
            llm=self.llm,
            verbose=False,
            allow_delegation=False,
        )

        return [self.policy_advisor, self.interview_coordinator, self.onboarding_coordinator]

    def build_tasks(self, task_description: str, context: dict) -> list[Task]:
        ctx_str = str(context)[:3000]

        policy_task = Task(
            description=f"""
Handle the HR policy query.

Context: {ctx_str}
Task: {task_description}

1. Search the policy knowledge base for the relevant policy section
2. Read the exact policy text and interpret it in plain English
3. Answer the question directly with the policy citation
4. If the answer is ambiguous or policy doesn't cover this case, escalate to HR Manager
5. Provide any relevant forms, deadlines, or links the employee needs

Output: clear answer with policy citation or escalation recommendation.
""",
            agent=self.policy_advisor,
            expected_output="Policy answer with citations or escalation flag",
        )

        scheduling_task = Task(
            description="""
Coordinate interview scheduling:

1. Review candidate availability and interviewer calendars
2. Find 3 optimal time slots within business hours
3. Account for timezone differences (suggest slots in candidate's local time)
4. Prepare calendar invite drafts with:
   - Interview type, duration, participants
   - Video conference link
   - Agenda/format for the interview
5. Draft candidate confirmation email (HITL-gated send)

Output: proposed interview slots with calendar drafts and email draft.
""",
            agent=self.interview_coordinator,
            expected_output="Proposed interview schedule with invite and email drafts",
        )

        onboarding_task = Task(
            description="""
Orchestrate the new hire onboarding:

1. Generate IT provisioning requests: email, laptop, access groups, software licenses
2. Prepare document collection checklist: ID proof, certificates, bank details, PF forms
3. Assign a buddy/mentor from the team
4. Create the first-week schedule:
   - Day 1: IT setup, team intro, HR orientation
   - Day 2-3: Product/tool training, process documentation review
   - Day 4-5: Shadowing, first task assignment
5. Draft welcome email with first-day details (HITL-gated send)

Output: onboarding checklist with IT tickets, schedule, and welcome draft.
""",
            agent=self.onboarding_coordinator,
            expected_output="Complete onboarding plan with IT tickets and welcome email draft",
        )

        return [policy_task, scheduling_task, onboarding_task]
