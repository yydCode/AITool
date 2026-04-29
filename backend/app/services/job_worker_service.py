"""任务 worker 服务。"""

from __future__ import annotations

import asyncio

from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.database import AsyncSessionLocal
from app.services.job_queue import JobQueue, get_job_queue
from app.services.job_service import JobService


class JobWorkerService:
    """消费队列中的 job 并执行。"""

    def __init__(self, session: AsyncSession, *, queue: JobQueue | None = None) -> None:
        self.session = session
        self.queue = queue or get_job_queue()

    async def process_next_job(self, *, timeout_seconds: int | None = None) -> bool:
        job_id = await self.queue.pop(timeout_seconds=timeout_seconds)
        if job_id is None:
            return False

        service = JobService(self.session)
        await service.execute_job(job_id=job_id)
        return True

    async def run_forever(self) -> None:
        while True:
            processed = await self.process_next_job(timeout_seconds=settings.JOB_QUEUE_POP_TIMEOUT_SECONDS)
            if not processed:
                await asyncio.sleep(0.2)


async def run_job_worker_forever() -> None:
    """worker 进程入口。"""

    while True:
        async with AsyncSessionLocal() as session:
            worker = JobWorkerService(session)
            await worker.process_next_job(timeout_seconds=settings.JOB_QUEUE_POP_TIMEOUT_SECONDS)
