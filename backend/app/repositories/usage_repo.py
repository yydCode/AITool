"""用量仓储。"""

from collections.abc import Sequence

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import UsageLog


class UsageRepository:
    """用量数据访问层。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def create(
        self,
        *,
        user_id: str,
        tool_id: str,
        provider: str,
        model: str,
        input_tokens: int,
        output_tokens: int,
        image_count: int,
        resolution: str | None,
        routing_mode: str,
        cost: float,
        latency_ms: int,
        status: str,
        request_id: str,
    ) -> UsageLog:
        usage = UsageLog(
            user_id=user_id,
            tool_id=tool_id,
            provider=provider,
            model=model,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            image_count=image_count,
            resolution=resolution,
            routing_mode=routing_mode,
            cost=cost,
            latency_ms=latency_ms,
            status=status,
            request_id=request_id,
        )
        self.session.add(usage)
        await self.session.flush()
        await self.session.refresh(usage)
        return usage

    async def list_by_user(self, user_id: str, limit: int = 20, offset: int = 0) -> Sequence[UsageLog]:
        result = await self.session.execute(
            select(UsageLog)
            .where(UsageLog.user_id == user_id)
            .order_by(UsageLog.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return result.scalars().all()

    async def count_by_user(self, user_id: str) -> int:
        result = await self.session.execute(select(func.count(UsageLog.id)).where(UsageLog.user_id == user_id))
        count = result.scalar_one()
        return int(count)
