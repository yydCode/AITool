"""工具执行服务。"""

from __future__ import annotations

from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.i18n import Locale
from app.models import User
from app.schemas.tool import ToolExecuteRequest
from app.services.tool_service import ToolService


class ExecutionService:
    """统一执行入口的稳定边界。

    当前先把执行流从目录查询中解耦, 保持对既有 `ToolService` 的复用,
    后续再继续把供应商路由、额度扣减、结果落库进一步拆成独立协作模块。
    """

    def __init__(self, session: AsyncSession, *, locale: Locale) -> None:
        self.tool_service = ToolService(session, locale=locale)

    def execute_tool_stream(
        self,
        *,
        user: User,
        tool_slug: str,
        payload: ToolExecuteRequest,
        request_id: str,
        request_base_url: str,
    ) -> AsyncGenerator[str, None]:
        return self.tool_service.execute_tool_stream(
            user=user,
            tool_slug=tool_slug,
            payload=payload,
            request_id=request_id,
            request_base_url=request_base_url,
        )
