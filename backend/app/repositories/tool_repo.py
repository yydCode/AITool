"""工具仓储。"""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Tool, ToolCategory


class ToolRepository:
    """工具数据访问层。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def list_active_tools(self) -> Sequence[Tool]:
        result = await self.session.execute(
            select(Tool).where(Tool.is_active.is_(True)).order_by(Tool.sort_order.asc(), Tool.created_at.asc())
        )
        return result.scalars().all()

    async def get_by_slug(self, slug: str) -> Tool | None:
        result = await self.session.execute(select(Tool).where(Tool.slug == slug))
        return result.scalar_one_or_none()

    async def get_category_by_slug(self, slug: str) -> ToolCategory | None:
        result = await self.session.execute(select(ToolCategory).where(ToolCategory.slug == slug))
        return result.scalar_one_or_none()

    async def create_category(
        self,
        *,
        slug: str,
        name: str,
        icon: str | None = None,
        sort_order: int = 0,
    ) -> ToolCategory:
        category = ToolCategory(slug=slug, name=name, icon=icon, sort_order=sort_order)
        self.session.add(category)
        await self.session.flush()
        await self.session.refresh(category)
        return category

    async def create_tool(
        self,
        *,
        slug: str,
        name: str,
        description: str,
        category_id: str,
        config: dict[str, Any],
        is_active: bool,
        sort_order: int,
    ) -> Tool:
        tool = Tool(
            slug=slug,
            name=name,
            description=description,
            category_id=category_id,
            config=config,
            is_active=is_active,
            sort_order=sort_order,
        )
        self.session.add(tool)
        await self.session.flush()
        await self.session.refresh(tool)
        return tool
