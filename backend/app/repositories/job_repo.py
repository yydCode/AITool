"""任务仓储。"""

from __future__ import annotations

from collections.abc import Sequence
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Job, JobOutput


class JobRepository:
    """任务数据访问层。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def create(
        self,
        *,
        user_id: str,
        capability_id: str,
        provider: str,
        provider_model: str,
        request_payload: dict[str, object],
        normalized_params: dict[str, object],
        request_id: str,
        status: str = "queued",
    ) -> Job:
        row = Job(
            user_id=user_id,
            capability_id=capability_id,
            status=status,
            provider=provider,
            provider_model=provider_model,
            request_payload=request_payload,
            normalized_params=normalized_params,
            request_id=request_id,
        )
        self.session.add(row)
        await self.session.flush()
        await self.session.refresh(row)
        return row

    async def get_by_id(self, job_id: str) -> Job | None:
        result = await self.session.execute(
            select(Job).where(Job.id == job_id).execution_options(populate_existing=True)
        )
        return result.scalar_one_or_none()

    async def list_by_user(self, user_id: str, limit: int = 20, offset: int = 0) -> Sequence[Job]:
        result = await self.session.execute(
            select(Job)
            .where(Job.user_id == user_id)
            .order_by(Job.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return result.scalars().all()

    async def count_by_user(self, user_id: str) -> int:
        result = await self.session.execute(select(func.count(Job.id)).where(Job.user_id == user_id))
        return int(result.scalar_one())

    async def mark_running(self, job: Job, *, provider_task_id: str) -> Job:
        job.status = "running"
        job.provider_task_id = provider_task_id
        await self.session.flush()
        await self.session.refresh(job)
        return job

    async def mark_failed(
        self,
        job: Job,
        *,
        error_code: str,
        error_message: str,
        completed_at: datetime,
    ) -> Job:
        job.status = "error"
        job.error_code = error_code
        job.error_message = error_message
        job.completed_at = completed_at
        await self.session.flush()
        await self.session.refresh(job)
        return job

    async def mark_done(
        self,
        job: Job,
        *,
        latency_ms: int,
        cost: float,
        completed_at: datetime,
    ) -> Job:
        job.status = "done"
        job.latency_ms = latency_ms
        job.cost = cost
        job.completed_at = completed_at
        await self.session.flush()
        await self.session.refresh(job)
        return job

    async def replace_outputs(
        self,
        job: Job,
        *,
        outputs: list[dict[str, object]],
    ) -> list[JobOutput]:
        for previous in list(job.outputs):
            await self.session.delete(previous)
        await self.session.flush()

        rows: list[JobOutput] = []
        for index, item in enumerate(outputs):
            row = JobOutput(
                job_id=job.id,
                role=str(item.get("role", "output")),
                asset_url=str(item["asset_url"]),
                mime_type=item.get("mime_type") if isinstance(item.get("mime_type"), str) else None,
                filename=item.get("filename") if isinstance(item.get("filename"), str) else None,
                width=item.get("width") if isinstance(item.get("width"), int) else None,
                height=item.get("height") if isinstance(item.get("height"), int) else None,
                size_bytes=item.get("size_bytes") if isinstance(item.get("size_bytes"), int) else None,
                sort_order=index,
            )
            self.session.add(row)
            rows.append(row)

        await self.session.flush()
        for row in rows:
            await self.session.refresh(row)
        return rows
