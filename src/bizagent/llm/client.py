import hashlib
import json
import random
import time
import threading

from langchain_openai import ChatOpenAI

from bizagent.config import settings


class TokenBucket:
    """Token bucket rate limiter for concurrent LLM calls."""
    def __init__(self, rate: float = 8.0, burst: int = 10):
        self.rate = rate
        self.burst = burst
        self.tokens = float(burst)
        self.last_refill = time.monotonic()
        self._lock = threading.Lock()

    def acquire(self) -> float:
        with self._lock:
            now = time.monotonic()
            elapsed = now - self.last_refill
            self.tokens = min(self.burst, self.tokens + elapsed * self.rate)
            self.last_refill = now
            if self.tokens >= 1.0:
                self.tokens -= 1.0
                return 0.0
            wait = (1.0 - self.tokens) / self.rate
            self.tokens = 0.0
            return wait


_BUCKET = TokenBucket(rate=8.0, burst=10)


def _get_llm_inner(temperature: float | None = None) -> ChatOpenAI:
    return ChatOpenAI(
        model=settings.deepseek_model,
        api_key=settings.deepseek_api_key,
        base_url=settings.deepseek_base_url,
        temperature=temperature if temperature is not None else settings.llm_temperature,
        max_tokens=settings.llm_max_tokens,
        request_timeout=60,
        max_retries=0,
    )


class RateLimitedLLM:
    def __init__(self, inner: ChatOpenAI):
        self._inner = inner

    def invoke(self, *args, **kwargs):
        max_retries = 5
        for attempt in range(max_retries):
            wait = _BUCKET.acquire()
            if wait > 0:
                time.sleep(wait)
            try:
                return self._inner.invoke(*args, **kwargs)
            except Exception as e:
                msg = str(e).lower()
                retryable = any(kw in msg for kw in ("rate", "429", "too many", "503", "500", "overloaded", "timeout", "connection"))
                if not retryable or attempt == max_retries - 1:
                    raise
                delay = min(30, 1.5 * (2 ** attempt) + random.uniform(0, 2))
                time.sleep(delay)

    async def ainvoke(self, *args, **kwargs):
        import asyncio
        max_retries = 5
        for attempt in range(max_retries):
            wait = _BUCKET.acquire()
            if wait > 0:
                await asyncio.sleep(wait)
            try:
                return await self._inner.ainvoke(*args, **kwargs)
            except Exception as e:
                msg = str(e).lower()
                retryable = any(kw in msg for kw in ("rate", "429", "too many", "503", "500", "overloaded", "timeout", "connection"))
                if not retryable or attempt == max_retries - 1:
                    raise
                delay = min(30, 1.5 * (2 ** attempt) + random.uniform(0, 2))
                await asyncio.sleep(delay)


_DEMO_CACHE: dict[str, tuple[float, object]] = {}
_CACHE_TTL = 300


def _cache_key(*args, **kwargs) -> str:
    raw = json.dumps({"args": [str(a)[:500] for a in args], "kwargs": {k: str(v)[:200] for k, v in kwargs.items()}}, sort_keys=True)
    return hashlib.md5(raw.encode()).hexdigest()


def get_llm(temperature: float | None = None) -> RateLimitedLLM:
    inner = _get_llm_inner(temperature)
    return RateLimitedLLM(inner)
