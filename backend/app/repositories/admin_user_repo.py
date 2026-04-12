"""后台独立账号仓储。"""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import Select, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AdminUser


class AdminUserRepository:
    """后台账号数据访问层。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_by_email(self, email: str) -> AdminUser | None:
        result = await self.session.execute(select(AdminUser).where(AdminUser.email == email))
        return result.scalar_one_or_none()

    async def get_by_id(self, admin_user_id: str) -> AdminUser | None:
        result = await self.session.execute(select(AdminUser).where(AdminUser.id == admin_user_id))
        return result.scalar_one_or_none()

    async def create(
        self,
        *,
        email: str,
        name: str,
        password_hash: str,
        role: str,
        is_active: bool,
        linked_user_id: str | None,
    ) -> AdminUser:
        row = AdminUser(
            email=email,
            name=name,
            password_hash=password_hash,
            role=role,
            is_active=is_active,
            linked_user_id=linked_user_id,
        )
        self.session.add(row)
        await self.session.flush()
        await self.session.refresh(row)
        return row

    async def touch_login(self, row: AdminUser) -> AdminUser:
        row.last_login_at = datetime.now(tz=UTC)
        await self.session.flush()
        await self.session.refresh(row)
        return row

    async def list_admin_users(
        self,
        *,
        page: int,
        page_size: int,
        keyword: str | None = None,
    ) -> tuple[list[AdminUser], int]:
        """分页读取后台账号。"""

        base_query: Select[tuple[AdminUser]] = select(AdminUser)
        count_query: Select[tuple[int]] = select(func.count(AdminUser.id))

        if keyword:
            like_keyword = f"%{keyword.strip()}%"
            condition = or_(AdminUser.email.ilike(like_keyword), AdminUser.name.ilike(like_keyword))
            base_query = base_query.where(condition)
            count_query = count_query.where(condition)

        offset = (page - 1) * page_size
        result = await self.session.execute(
            base_query.order_by(AdminUser.created_at.desc()).offset(offset).limit(page_size)
        )
        total_result = await self.session.execute(count_query)
        return list(result.scalars().all()), int(total_result.scalar_one())

    async def update_access(
        self,
        *,
        row: AdminUser,
        role: str,
        is_active: bool,
    ) -> AdminUser:
        row.role = role
        row.is_active = is_active
        await self.session.flush()
        await self.session.refresh(row)
        return row
