from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class ToolPermission(str, Enum):
    READ = "read"
    WRITE = "write"
    EXECUTE = "execute"


@dataclass
class BaseTool(ABC):
    name: str
    description: str
    permissions: list[ToolPermission] = field(default_factory=lambda: [ToolPermission.READ])
    requires_hitl: bool = False

    @abstractmethod
    async def execute(self, **kwargs: Any) -> dict[str, Any]:
        ...

    def to_langchain_tool(self):
        from langchain_core.tools import StructuredTool
        from pydantic import create_model

        fields = {"input": (str, ...)}
        DynamicModel = create_model(f"{self.name}_input", **fields)

        async def _runner(input: str = "") -> str:
            result = await self.execute(input=input)
            return str(result.get("output", result))

        return StructuredTool(
            name=self.name,
            description=self.description,
            func=_runner,
            coroutine=_runner,
            args_schema=DynamicModel,
        )
