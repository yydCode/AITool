"""用户仓储。"""

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import User


class UserRepository:
    """用户数据访问层。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_by_email(self, email: str) -> User | None:
        result = await self.session.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()

    async def get_by_id(self, user_id: str) -> User | None:
        result = await self.session.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()

    async def create(
        self,
        *,
        email: str,
        name: str,
        password_hash: str,
        credits: int,
        plan: str,
        cms_role: str = "editor",
        backoffice_enabled: bool = True,
    ) -> User:
        user = User(
            email=email,
            name=name,
            password_hash=password_hash,
            credits=credits,
            plan=plan,
            cms_role=cms_role,
            backoffice_enabled=backoffice_enabled,
        )
        self.session.add(user)
        await self.session.flush()
        await self.session.refresh(user)
        return user

    async def update_credits(self, user: User, credits: int) -> User:
        user.credits = credits
        await self.session.flush()
        await self.session.refresh(user)
        return user

    async def touch_backoffice_login(self, user: User) -> User:
        """记录最近一次后台登录时间, 用于审计与权限追踪。"""
        user.last_backoffice_login_at = datetime.now(tz=UTC)
        await self.session.flush()
        await self.session.refresh(user)
        return user
