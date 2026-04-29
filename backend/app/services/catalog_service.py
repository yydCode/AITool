"""工具目录服务。"""

from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.i18n import Locale
from app.schemas.tool import ToolDetail, ToolSummary
from app.services.tool_service import ToolService


class CatalogService:
    """公开工具目录与工具详情的稳定入口。

    这里先复用既有 `ToolService`, 但把“目录查询”和“执行编排”在服务边界上拆开,
    便于后续继续把工具定义、价格策略和执行策略独立治理。
    """

    def __init__(self, session: AsyncSession, *, locale: Locale) -> None:
        self.tool_service = ToolService(session, locale=locale)

    async def list_public_tools(self) -> list[ToolSummary]:
        return await self.tool_service.list_tools()

    async def get_public_tool_detail(self, slug: str) -> ToolDetail:
        return await self.tool_service.get_tool_detail(slug)
