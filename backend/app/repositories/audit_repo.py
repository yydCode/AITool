"""审计日志仓储。"""

from __future__ import annotations

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AuditLog


class AuditRepository:
    """集中封装关键操作的审计落库。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def create(
        self,
        *,
        user_id: str | None,
        action: str,
        resource_type: str,
        resource_id: str | None,
        detail: dict[str, object],
    ) -> AuditLog:
        row = AuditLog(
            user_id=user_id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            detail=detail,
        )
        self.session.add(row)
        await self.session.flush()
        await self.session.refresh(row)
        return row

    async def list_paginated(
        self,
        *,
        page: int,
        page_size: int,
        action: str | None = None,
        user_id: str | None = None,
    ) -> tuple[list[AuditLog], int]:
        """分页读取审计日志。"""

        base_query: Select[tuple[AuditLog]] = select(AuditLog)
        count_query: Select[tuple[int]] = select(func.count(AuditLog.id))

        if action:
            base_query = base_query.where(AuditLog.action == action)
            count_query = count_query.where(AuditLog.action == action)
        if user_id:
            base_query = base_query.where(AuditLog.user_id == user_id)
            count_query = count_query.where(AuditLog.user_id == user_id)

        offset = (page - 1) * page_size
        result = await self.session.execute(
            base_query.order_by(AuditLog.created_at.desc()).offset(offset).limit(page_size)
        )
        total_result = await self.session.execute(count_query)
        return list(result.scalars().all()), int(total_result.scalar_one())
