import pytest

from bizagent.memory.working import WorkingMemory
from bizagent.memory.longterm import LongTermMemory
from bizagent.memory.episodic import EpisodicMemory


class TestWorkingMemory:
    @pytest.mark.asyncio
    async def test_set_and_get(self):
        wm = WorkingMemory()
        await wm.set("test-key", {"value": 42})
        result = await wm.get("test-key")
        assert result == {"value": 42}

    @pytest.mark.asyncio
    async def test_get_missing(self):
        wm = WorkingMemory()
        result = await wm.get("nonexistent")
        assert result is None

    @pytest.mark.asyncio
    async def test_delete(self):
        wm = WorkingMemory()
        await wm.set("test-key", {"value": 42})
        await wm.delete("test-key")
        result = await wm.get("test-key")
        assert result is None

    @pytest.mark.asyncio
    async def test_session_context(self):
        wm = WorkingMemory()
        await wm.set_session_context("sess-1", {"domain": "ops", "intent": "check inventory"})
        result = await wm.get_session_context("sess-1")
        assert result["domain"] == "ops"


class TestLongTermMemory:
    @pytest.mark.asyncio
    async def test_store_and_search(self):
        ltm = LongTermMemory()
        await ltm.store("ops", "Inventory stock-out alert for SKU ABC-123", {"type": "alert"})
        results = await ltm.search("ops", "inventory stock-out")
        assert len(results) > 0

    @pytest.mark.asyncio
    async def test_store_and_search_no_match(self):
        ltm = LongTermMemory()
        await ltm.store("ops", "Inventory levels normal", {"type": "info"})
        results = await ltm.search("ops", "shipping delay carrier")
        assert len(results) == 0

    @pytest.mark.asyncio
    async def test_get_context(self):
        ltm = LongTermMemory()
        await ltm.store("ops", "Inventory reorder alert for SKU XYZ", {"type": "alert"})
        await ltm.store("sales", "New lead scored 85 — hot", {"type": "lead"})
        context = await ltm.get_context(["ops", "sales"], "alert lead")
        assert "ops" in context or "sales" in context


class TestEpisodicMemory:
    @pytest.mark.asyncio
    async def test_log_and_retrieve(self):
        em = EpisodicMemory()
        await em.log("sess-1", "user-1", "query", "intent_router", "ok", {"intent": "check inventory"})
        entries = await em.get_session_log("sess-1")
        assert len(entries) == 1
        assert entries[0].node == "intent_router"

    @pytest.mark.asyncio
    async def test_get_errors(self):
        em = EpisodicMemory()
        await em.log("sess-1", "user-1", "query", "router", "error", error="Parse failure")
        await em.log("sess-2", "user-1", "query", "router", "ok")
        errors = await em.get_errors(since_hours=1)
        assert len(errors) >= 1
        assert errors[0].status == "error"

    @pytest.mark.asyncio
    async def test_get_recent(self):
        em = EpisodicMemory()
        for i in range(5):
            await em.log(f"sess-{i}", "user-1", "query", "router", "ok")
        recent = await em.get_recent(limit=3)
        assert len(recent) == 3
