"""用户仓储。"""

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

    async def create(self, *, email: str, name: str, password_hash: str, credits: int, plan: str) -> User:
        user = User(email=email, name=name, password_hash=password_hash, credits=credits, plan=plan)
        self.session.add(user)
        await self.session.flush()
        await self.session.refresh(user)
        return user

    async def update_credits(self, user: User, credits: int) -> User:
        user.credits = credits
        await self.session.flush()
        await self.session.refresh(user)
        return user
