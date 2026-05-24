import json
import time
from typing import Any, Optional


class WorkingMemory:
    """In-memory stub for Redis working memory.
    Replace with actual Redis client in production."""

    def __init__(self):
        self._store: dict[str, dict[str, Any]] = {}
        self._ttl: dict[str, float] = {}

    async def get(self, key: str) -> Optional[dict[str, Any]]:
        entry = self._store.get(key)
        if entry and key in self._ttl:
            if time.time() > self._ttl[key]:
                del self._store[key]
                del self._ttl[key]
                return None
        return entry

    async def set(self, key: str, value: dict[str, Any], ttl_seconds: int = 86400) -> None:
        self._store[key] = value
        self._ttl[key] = time.time() + ttl_seconds

    async def delete(self, key: str) -> None:
        self._store.pop(key, None)
        self._ttl.pop(key, None)

    async def get_session_context(self, session_id: str) -> Optional[dict[str, Any]]:
        return await self.get(f"session:{session_id}")

    async def set_session_context(self, session_id: str, context: dict[str, Any]) -> None:
        await self.set(f"session:{session_id}", context, ttl_seconds=86400)


working_memory = WorkingMemory()
