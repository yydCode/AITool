"""工具编排服务。"""

from __future__ import annotations

import time
from collections.abc import AsyncGenerator
from datetime import UTC, datetime
from math import ceil

import structlog
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import Tool, User
from app.repositories import ToolRepository, UsageRepository, UserRepository
from app.schemas.common import SSEDoneEvent, SSEErrorEvent, SSEStartEvent, SSEUsage
from app.schemas.tool import ToolDetail, ToolSummary
from app.services.llm_service import LLMService, ModelUnavailableError
from app.services.sse import encode_sse_event

logger = structlog.get_logger()


class ToolService:
    """工具执行业务编排。"""

    def __init__(self, session: AsyncSession, llm_service: LLMService | None = None):
        self.session = session
        self.tool_repo = ToolRepository(session)
        self.user_repo = UserRepository(session)
        self.usage_repo = UsageRepository(session)
        self.llm_service = llm_service or LLMService()

    async def ensure_bootstrap_tools(self) -> None:
        """初始化默认工具数据。"""
        category = await self.tool_repo.get_category_by_slug("text")
        if category is None:
            category = await self.tool_repo.create_category(slug="text", name="文本", icon="text", sort_order=1)

        tool = await self.tool_repo.get_by_slug("text-generator")
        if tool is None:
            await self.tool_repo.create_tool(
                slug="text-generator",
                name="文本生成",
                description="输入提示词并获得流式文本输出。",
                category_id=category.id,
                config={
                    "default_model": settings.DEFAULT_MODEL,
                    "input_schema": {
                        "type": "object",
                        "required": ["prompt"],
                        "properties": {
                            "prompt": {"type": "string", "description": "文本提示词"},
                        },
                    },
                },
                is_active=True,
                sort_order=1,
            )

        await self.session.commit()

    async def list_tools(self) -> list[ToolSummary]:
        tools = await self.tool_repo.list_active_tools()
        return [
            ToolSummary(
                slug=t.slug,
                name=t.name,
                description=t.description,
                category=t.category.slug,
                is_active=t.is_active,
                sort_order=t.sort_order,
            )
            for t in tools
        ]

    async def get_tool_detail(self, slug: str) -> ToolDetail:
        tool = await self._get_tool_or_404(slug)
        return ToolDetail(
            slug=tool.slug,
            name=tool.name,
            description=tool.description,
            category=tool.category.slug,
            is_active=tool.is_active,
            sort_order=tool.sort_order,
            input_schema=tool.config.get("input_schema", {}),
            default_model=str(tool.config.get("default_model", settings.DEFAULT_MODEL)),
        )

    async def execute_text_generator_stream(
        self,
        *,
        user: User,
        tool_slug: str,
        prompt: str,
        model: str | None,
        request_id: str,
    ) -> AsyncGenerator[str, None]:
        """执行文本生成并返回 SSE 数据流。"""
        tool = await self._get_tool_or_404(tool_slug)
        if tool.slug != "text-generator":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="unsupported tool")

        resolved_tool_slug = tool.slug
        selected_model = model or str(tool.config.get("default_model", settings.DEFAULT_MODEL))
        input_tokens = self._estimate_tokens(prompt)
        reserved_credits = max(settings.MIN_EXECUTION_CREDITS, ceil((input_tokens * 2) / 100))
        if user.credits < reserved_credits:
            payload = SSEErrorEvent(
                code="INSUFFICIENT_CREDITS",
                message=f"credits not enough, need at least {reserved_credits}",
                request_id=request_id,
            )
            yield encode_sse_event("error", payload.model_dump())
            return

        start_payload = SSEStartEvent(
            request_id=request_id,
            tool_slug=resolved_tool_slug,
            model=selected_model,
            started_at=datetime.now(tz=UTC).isoformat(),
        )
        yield encode_sse_event("start", start_payload.model_dump())

        start_perf = time.perf_counter()
        output_text = ""
        chunk_index = 0

        try:
            async for delta in self.llm_service.chat_stream(model=selected_model, prompt=prompt):
                output_text += delta
                yield encode_sse_event("delta", {"text": delta, "chunk_index": chunk_index})
                chunk_index += 1

            output_tokens = self._estimate_tokens(output_text)
            latency_ms = int((time.perf_counter() - start_perf) * 1000)
            credits_cost = max(reserved_credits, ceil((input_tokens + output_tokens) / 100))
            credits_after = max(user.credits - credits_cost, 0)
            await self.user_repo.update_credits(user, credits_after)

            usage = SSEUsage(
                input_tokens=input_tokens,
                output_tokens=output_tokens,
                cost=round((input_tokens + output_tokens) * 0.000002, 6),
            )
            await self.usage_repo.create(
                user_id=user.id,
                tool_id=tool.id,
                model=selected_model,
                input_tokens=usage.input_tokens,
                output_tokens=usage.output_tokens,
                cost=usage.cost,
                latency_ms=latency_ms,
                status="success",
                request_id=request_id,
            )
            await self.session.commit()

            done_payload = SSEDoneEvent(usage=usage, latency_ms=latency_ms, status="success")
            logger.info(
                "tool_execution_done",
                level="info",
                request_id=request_id,
                tool_slug=resolved_tool_slug,
                status="success",
                latency_ms=latency_ms,
            )
            yield encode_sse_event("done", done_payload.model_dump())
        except ModelUnavailableError as exc:
            await self.session.rollback()
            latency_ms = int((time.perf_counter() - start_perf) * 1000)
            logger.error(
                "tool_execution_error",
                level="error",
                request_id=request_id,
                tool_slug=resolved_tool_slug,
                status="model_unavailable",
                latency_ms=latency_ms,
            )
            error_payload = SSEErrorEvent(
                code="MODEL_UNAVAILABLE",
                message=f"model unavailable: {exc}",
                request_id=request_id,
            )
            yield encode_sse_event("error", error_payload.model_dump())
        except Exception as exc:
            await self.session.rollback()
            latency_ms = int((time.perf_counter() - start_perf) * 1000)
            logger.error(
                "tool_execution_error",
                level="error",
                request_id=request_id,
                tool_slug=resolved_tool_slug,
                status="error",
                latency_ms=latency_ms,
                error=str(exc),
            )
            error_payload = SSEErrorEvent(
                code="TOOL_EXECUTION_FAILED",
                message="execution failed",
                request_id=request_id,
            )
            yield encode_sse_event("error", error_payload.model_dump())

    async def _get_tool_or_404(self, slug: str) -> Tool:
        tool = await self.tool_repo.get_by_slug(slug)
        if tool is None or not tool.is_active:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="tool not found")
        return tool

    @staticmethod
    def _estimate_tokens(text: str) -> int:
        # 经验估算: 1 token ~= 4 chars。
        return max(1, ceil(len(text) / 4))
