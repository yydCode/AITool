"""设备会话仓储。"""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import UserSession


class SessionRepository:
    """封装刷新令牌会话 CRUD。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def create(
        self,
        *,
        user_id: str,
        refresh_token_hash: str,
        device_id: str,
        user_agent: str | None,
        ip_address: str | None,
        expires_at: datetime,
    ) -> UserSession:
        row = UserSession(
            user_id=user_id,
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

    async def get_by_refresh_token_hash(self, refresh_token_hash: str) -> UserSession | None:
        result = await self.session.execute(
            select(UserSession).where(UserSession.refresh_token_hash == refresh_token_hash)
        )
        return result.scalar_one_or_none()

    async def list_active_by_user(self, user_id: str) -> list[UserSession]:
        result = await self.session.execute(
            select(UserSession)
            .where(
                UserSession.user_id == user_id,
                UserSession.revoked_at.is_(None),
                UserSession.expires_at > datetime.now(tz=UTC),
            )
            .order_by(UserSession.created_at.desc())
        )
        return list(result.scalars().all())

    async def revoke(self, row: UserSession) -> UserSession:
        row.revoked_at = datetime.now(tz=UTC)
        await self.session.flush()
        await self.session.refresh(row)
        return row
