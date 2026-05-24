from abc import ABC, abstractmethod
from typing import Any

from bizagent.llm import get_llm
from bizagent.tools.stubs import MockTool, get_mock_tools


class BaseCrew(ABC):
    domain: str

    def __init__(self, tools: dict[str, MockTool] | None = None, llm=None):
        self.tools = tools or get_mock_tools()
        self.llm = llm if llm is not None else get_llm()

    @abstractmethod
    def build_agents(self) -> list[Any]:
        ...

    @abstractmethod
    def build_tasks(self, task_description: str, context: dict) -> list[Any]:
        ...

    async def run(self, task_description: str, context: dict) -> dict:
        try:
            from crewai import Crew, Process

            agents = self.build_agents()
            tasks = self.build_tasks(task_description, context)

            crew = Crew(
                agents=agents,
                tasks=tasks,
                process=Process.hierarchical,
                manager_llm=self.llm,
                verbose=False,
            )

            result = crew.kickoff()
            return {
                "status": "ok",
                "summary": str(result)[:2000],
                "data": {"raw_output": str(result)},
            }
        except Exception as e:
            return {
                "status": "error",
                "summary": f"{self.domain.upper()} crew failed: {e}",
                "error": str(e),
            }
