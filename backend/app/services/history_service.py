"""用户执行历史服务。"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from datetime import datetime
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import User
from app.repositories import JobRepository, UsageRepository
from app.schemas.user import UsageListResponse, UsageRecordResponse


@dataclass(slots=True)
class _HistoryRecord:
    id: str
    tool_slug: str | None
    capability_slug: str | None
    provider: str
    model: str
    input_tokens: int
    output_tokens: int
    image_count: int
    resolution: str | None
    routing_mode: str
    cost: float
    latency_ms: int
    status: str
    request_id: str
    created_at: datetime


class HistoryService:
    """为账户页和后续历史页提供稳定的执行记录读取入口。"""

    def __init__(self, session: AsyncSession) -> None:
        self.job_repo = JobRepository(session)
        self.usage_repo = UsageRepository(session)

    async def list_user_history(
        self,
        *,
        user: User,
        limit: int = 20,
        offset: int = 0,
    ) -> UsageListResponse:
        usage_rows = await self.usage_repo.list_by_user(user.id, limit=limit + offset, offset=0)
        usage_total = await self.usage_repo.count_by_user(user.id)
        job_rows = await self.job_repo.list_by_user(user.id, limit=limit + offset, offset=0)
        job_total = await self.job_repo.count_by_user(user.id)

        merged_rows = [
            *[self._from_usage_row(row) for row in usage_rows],
            *[self._from_job_row(row) for row in job_rows],
        ]
        merged_rows.sort(key=lambda item: item.created_at, reverse=True)
        selected_rows = merged_rows[offset : offset + limit]
        items = [
            UsageRecordResponse(**asdict(record))
            for record in selected_rows
        ]
        return UsageListResponse(items=items, total=usage_total + job_total)

    @staticmethod
    def _from_usage_row(row: Any) -> _HistoryRecord:
        return _HistoryRecord(
            id=row.id,
            tool_slug=row.tool.slug,
            capability_slug=None,
            provider=row.provider,
            model=row.model,
            input_tokens=row.input_tokens,
            output_tokens=row.output_tokens,
            image_count=row.image_count,
            resolution=row.resolution,
            routing_mode=row.routing_mode,
            cost=row.cost,
            latency_ms=row.latency_ms,
            status=row.status,
            request_id=row.request_id,
            created_at=row.created_at,
        )

    @staticmethod
    def _from_job_row(row: Any) -> _HistoryRecord:
        resolution: str | None = None
        for output in row.outputs:
            if output.width and output.height:
                resolution = f"{output.width}x{output.height}"
                break

        return _HistoryRecord(
            id=row.id,
            tool_slug=None,
            capability_slug=row.capability.slug,
            provider=row.provider,
            model=row.provider_model,
            input_tokens=0,
            output_tokens=0,
            image_count=max(len(row.outputs), 1),
            resolution=resolution,
            routing_mode="primary",
            cost=row.cost,
            latency_ms=row.latency_ms or 0,
            status=row.status,
            request_id=row.request_id,
            created_at=row.created_at,
        )
