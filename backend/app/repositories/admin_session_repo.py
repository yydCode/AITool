"""后台独立账号会话仓储。"""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AdminSession


class AdminSessionRepository:
    """后台 refresh token 会话 CRUD。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def create(
        self,
        *,
        admin_user_id: str,
        refresh_token_hash: str,
        device_id: str,
        user_agent: str | None,
        ip_address: str | None,
        expires_at: datetime,
    ) -> AdminSession:
        row = AdminSession(
            admin_user_id=admin_user_id,
            refresh_token_hash=refresh_token_hash,
            device_id=device_id,
            user_agent=user_agent,
            ip_address=ip_address,
            expires_at=expires_at,
        )
        self.session.add(row)
        await self.session.flush()
        await self.session.refresh(row)
        return row

    async def get_by_refresh_token_hash(self, refresh_token_hash: str) -> AdminSession | None:
        result = await self.session.execute(
            select(AdminSession).where(AdminSession.refresh_token_hash == refresh_token_hash)
        )
        return result.scalar_one_or_none()

    async def revoke(self, row: AdminSession) -> AdminSession:
        row.revoked_at = datetime.now(tz=UTC)
        await self.session.flush()
        await self.session.refresh(row)
        return row
