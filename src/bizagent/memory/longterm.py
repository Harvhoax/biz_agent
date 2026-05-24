import time
import uuid
from typing import Any, Optional


class LongTermMemory:
    """In-memory stub for Qdrant vector store.
    Replace with actual Qdrant client in production."""

    def __init__(self):
        self._collections: dict[str, list[dict[str, Any]]] = {}

    def _ensure_collection(self, domain: str) -> str:
        collection = f"bizagent_{domain}"
        if collection not in self._collections:
            self._collections[collection] = []
        return collection

    async def store(
        self,
        domain: str,
        text: str,
        metadata: Optional[dict[str, Any]] = None,
        embedding: Optional[list[float]] = None,
    ) -> str:
        collection = self._ensure_collection(domain)
        entry_id = str(uuid.uuid4())
        entry = {
            "id": entry_id,
            "text": text,
            "metadata": metadata or {},
            "embedding": embedding or [],
            "timestamp": time.time(),
        }
        self._collections[collection].append(entry)
        return entry_id

    async def search(
        self,
        domain: str,
        query: str,
        limit: int = 5,
    ) -> list[dict[str, Any]]:
        collection = self._ensure_collection(domain)
        query_lower = query.lower()

        scored = []
        for entry in self._collections[collection]:
            score = 0.0
            text_lower = entry["text"].lower()
            if any(w in text_lower for w in query_lower.split()):
                score += 0.5
            metadata = entry.get("metadata", {})
            if any(query_lower in str(v).lower() for v in metadata.values()):
                score += 0.3
            scored.append((score, entry))

        scored.sort(key=lambda x: x[0], reverse=True)
        return [entry for score, entry in scored[:limit] if score > 0]

    async def get_context(
        self,
        domains: list[str],
        query: str,
        limit_per_domain: int = 3,
    ) -> dict[str, list[dict[str, Any]]]:
        result: dict[str, list[dict[str, Any]]] = {}
        for domain in domains:
            results = await self.search(domain, query, limit=limit_per_domain)
            if results:
                result[domain] = results
        return result


long_term_memory = LongTermMemory()
