"""任务队列抽象。"""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable
from queue import Empty, Queue
from typing import Protocol, cast

from redis.asyncio import Redis

from app.config import settings


class JobQueue(Protocol):
    """为 API 与 worker 提供统一队列接口。"""

    async def enqueue(self, job_id: str) -> None: ...

    async def pop(self, *, timeout_seconds: int | None = None) -> str | None: ...

    async def clear(self) -> None: ...


class MemoryJobQueue:
    """测试与无外部依赖场景下的轻量队列。"""

    def __init__(self) -> None:
        self._queue: Queue[str] = Queue()

    async def enqueue(self, job_id: str) -> None:
        self._queue.put(job_id)

    async def pop(self, *, timeout_seconds: int | None = None) -> str | None:
        timeout = timeout_seconds if timeout_seconds is not None else settings.JOB_QUEUE_POP_TIMEOUT_SECONDS

        def _get() -> str | None:
            try:
                return self._queue.get(timeout=timeout)
            except Empty:
                return None

        return await asyncio.to_thread(_get)

    async def clear(self) -> None:
        while True:
            try:
                self._queue.get_nowait()
            except Empty:
                return


class RedisJobQueue:
    """生产默认使用的 Redis 队列。"""

    def __init__(self) -> None:
        self._redis = Redis.from_url(settings.REDIS_URL, decode_responses=True)
        self._queue_key = settings.JOB_QUEUE_REDIS_KEY

    async def enqueue(self, job_id: str) -> None:
        await cast(Awaitable[int], self._redis.rpush(self._queue_key, job_id))

    async def pop(self, *, timeout_seconds: int | None = None) -> str | None:
        timeout = timeout_seconds if timeout_seconds is not None else settings.JOB_QUEUE_POP_TIMEOUT_SECONDS
        result = await cast(Awaitable[list[str] | None], self._redis.blpop(self._queue_key, timeout=timeout))
        if result is None:
            return None
        _, job_id = result
        return cast(str | None, job_id)

    async def clear(self) -> None:
        await cast(Awaitable[int], self._redis.delete(self._queue_key))


_memory_queue = MemoryJobQueue()
_redis_queue = RedisJobQueue()


def get_job_queue() -> JobQueue:
    """根据配置返回当前队列实现。"""

    if settings.JOB_QUEUE_DRIVER == "memory":
        return _memory_queue
    return _redis_queue
