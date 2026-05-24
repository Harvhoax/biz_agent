import json
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, Optional


@dataclass
class AuditEntry:
    session_id: str
    user_id: str
    event_type: str
    node: str
    status: str
    data: dict[str, Any] = field(default_factory=dict)
    error: Optional[str] = None
    timestamp: float = field(default_factory=time.time)


class EpisodicMemory:
    """In-memory stub for Postgres audit log.
    Replace with actual Postgres connection in production."""

    def __init__(self):
        self._entries: list[AuditEntry] = []

    async def log(
        self,
        session_id: str,
        user_id: str,
        event_type: str,
        node: str,
        status: str,
        data: Optional[dict[str, Any]] = None,
        error: Optional[str] = None,
    ) -> None:
        self._entries.append(
            AuditEntry(
                session_id=session_id,
                user_id=user_id,
                event_type=event_type,
                node=node,
                status=status,
                data=data or {},
                error=error,
            )
        )

    async def get_session_log(self, session_id: str) -> list[AuditEntry]:
        return [e for e in self._entries if e.session_id == session_id]

    async def get_recent(self, limit: int = 100) -> list[AuditEntry]:
        return sorted(self._entries, key=lambda e: e.timestamp, reverse=True)[:limit]

    async def get_errors(self, since_hours: float = 24.0) -> list[AuditEntry]:
        cutoff = time.time() - (since_hours * 3600)
        return [
            e for e in self._entries
            if e.status == "error" and e.timestamp >= cutoff
        ]

    async def get_pattern(self, event_type: str, limit: int = 10) -> list[dict[str, Any]]:
        """Find recurring patterns for learning."""
        matches = [e for e in self._entries if e.event_type == event_type]
        resolution_patterns: dict[str, int] = {}
        for e in matches:
            if e.data.get("resolution"):
                resolution_patterns[e.data["resolution"]] = resolution_patterns.get(e.data["resolution"], 0) + 1
        sorted_patterns = sorted(resolution_patterns.items(), key=lambda x: x[1], reverse=True)
        return [{"pattern": p, "count": c} for p, c in sorted_patterns[:limit]]


episodic_memory = EpisodicMemory()
