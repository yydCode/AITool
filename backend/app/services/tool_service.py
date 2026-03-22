"""工具编排服务。"""

from __future__ import annotations

import time
from collections.abc import AsyncGenerator
from datetime import UTC, datetime
from math import ceil
from typing import Any, cast

import structlog
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import Tool, ToolCategory, User
from app.repositories import ToolRepository, UsageRepository, UserRepository
from app.schemas.common import (
    SSEAsset,
    SSEDoneEvent,
    SSEErrorEvent,
    SSEProviderTrace,
    SSEStartEvent,
    SSEUsage,
)
from app.schemas.tool import ToolDetail, ToolExecuteRequest, ToolSummary
from app.services.llm_service import LLMService, ModelUnavailableError
from app.services.providers import (
    ByteDanceImageProvider,
    ExecutionAsset,
    FalImageProvider,
    ImageExecutionRequest,
    ImageExecutionResult,
    LLMHelperProvider,
    PromptRewriteResult,
    ProviderExecutionError,
    ProviderName,
    ProviderNotConfiguredError,
    RoutingMode,
)
from app.services.public_asset_service import PublicAssetService
from app.services.sse import encode_sse_event

logger = structlog.get_logger()

IMAGE_TOOL_DEFINITIONS: tuple[dict[str, Any], ...] = (
    {
        "slug": "background-remover",
        "name": "Background Remover",
        "description": "Remove backgrounds from portraits and product photos with clean subject edges.",
        "category": "image",
        "sort_order": 1,
        "config": {
            "mode": "image",
            "default_model": "fal-ai/bria/background/remove",
            "input_schema": {
                "type": "object",
                "required": ["input_asset"],
                "properties": {
                    "input_asset": {"type": "object", "description": "Source image asset"},
                    "tool_options": {
                        "type": "object",
                        "properties": {
                            "output_format": {"type": "string", "enum": ["png", "webp"]},
                        },
                    },
                },
            },
            "execution": {
                "primary_provider": "fal",
                "primary_model": "fal-ai/bria/background/remove",
                "fallback_provider": None,
                "fallback_model": None,
                "helper_enabled": False,
                "default_prompt": None,
                "default_tool_options": {"output_format": "png"},
            },
        },
    },
    {
        "slug": "image-upscaler",
        "name": "Image Upscaler",
        "description": "Enhance low-resolution images for cleaner product shots, portraits, and detail crops.",
        "category": "image",
        "sort_order": 2,
        "config": {
            "mode": "image",
            "default_model": "fal-ai/topaz/upscale/image",
            "input_schema": {
                "type": "object",
                "required": ["input_asset"],
                "properties": {
                    "input_asset": {"type": "object", "description": "Source image asset"},
                    "tool_options": {
                        "type": "object",
                        "properties": {
                            "scale": {"type": "integer", "enum": [2, 4]},
                        },
                    },
                },
            },
            "execution": {
                "primary_provider": "fal",
                "primary_model": "fal-ai/topaz/upscale/image",
                "fallback_provider": None,
                "fallback_model": None,
                "helper_enabled": False,
                "default_prompt": None,
                "default_tool_options": {"scale": 2},
            },
        },
    },
    {
        "slug": "magic-eraser",
        "name": "Magic Eraser",
        "description": "Remove unwanted objects or distractions and reconstruct the surrounding scene naturally.",
        "category": "image",
        "sort_order": 3,
        "config": {
            "mode": "image",
            "default_model": "doubao-seedream-4-0-250828",
            "input_schema": {
                "type": "object",
                "required": ["input_asset"],
                "properties": {
                    "input_asset": {"type": "object", "description": "Source image asset"},
                    "prompt": {"type": "string", "description": "Describe the element to remove"},
                    "mask_asset": {"type": "object", "description": "Optional mask asset"},
                },
            },
            "execution": {
                "primary_provider": "bytedance",
                "primary_model": "doubao-seedream-4-0-250828",
                "fallback_provider": "fal",
                "fallback_model": "fal-ai/bytedance/seedream/v5/lite/edit",
                "helper_enabled": True,
                "default_prompt": "Remove the unwanted object and reconstruct the scene naturally.",
                "default_tool_options": {"output_format": "png"},
            },
        },
    },
    {
        "slug": "change-background",
        "name": "Change Background",
        "description": (
            "Swap backgrounds for product photography and polished marketing images "
            "without rebuilding the subject."
        ),
        "category": "image",
        "sort_order": 4,
        "config": {
            "mode": "image",
            "default_model": "doubao-seedream-4-0-250828",
            "input_schema": {
                "type": "object",
                "required": ["input_asset"],
                "properties": {
                    "input_asset": {"type": "object", "description": "Source image asset"},
                    "prompt": {"type": "string", "description": "Describe the new background or set"},
                    "tool_options": {
                        "type": "object",
                        "properties": {
                            "background_style": {"type": "string"},
                        },
                    },
                },
            },
            "execution": {
                "primary_provider": "bytedance",
                "primary_model": "doubao-seedream-4-0-250828",
                "fallback_provider": "fal",
                "fallback_model": "fal-ai/bytedance/seedream/v5/lite/edit",
                "helper_enabled": True,
                "default_prompt": "Replace the current background with a polished studio-quality setting.",
                "default_tool_options": {"background_style": "studio"},
            },
        },
    },
    {
        "slug": "watermark-remover",
        "name": "Watermark Remover",
        "description": "One-click removal for text or logo watermarks while preserving the underlying image texture.",
        "category": "image",
        "sort_order": 5,
        "config": {
            "mode": "image",
            "default_model": "doubao-seedream-4-0-250828",
            "input_schema": {
                "type": "object",
                "required": ["input_asset"],
                "properties": {
                    "input_asset": {"type": "object", "description": "Source image asset"},
                },
            },
            "execution": {
                "primary_provider": "bytedance",
                "primary_model": "doubao-seedream-4-0-250828",
                "fallback_provider": "fal",
                "fallback_model": "fal-ai/bytedance/seedream/v5/lite/edit",
                "helper_enabled": False,
                "default_prompt": "Remove the watermark or logo automatically and restore the hidden pixels naturally.",
                "default_tool_options": {"output_format": "png"},
            },
        },
    },
)

TEXT_TOOL_DEFINITION: dict[str, Any] = {
    "slug": "text-generator",
    "name": "Text Generator",
    "description": "Legacy text generation surface retained for internal helper flows.",
    "category": "text",
    "sort_order": 99,
    "is_active": True,
    "config": {
        "mode": "text",
        "default_model": settings.DEFAULT_MODEL,
        "input_schema": {
            "type": "object",
            "required": ["prompt"],
            "properties": {
                "prompt": {"type": "string", "description": "文本提示词"},
            },
        },
    },
}


class ToolService:
    """工具执行业务编排。"""

    def __init__(self, session: AsyncSession, llm_service: LLMService | None = None):
        self.session = session
        self.tool_repo = ToolRepository(session)
        self.user_repo = UserRepository(session)
        self.usage_repo = UsageRepository(session)
        self.llm_service = llm_service or LLMService()
        self.fal_provider = FalImageProvider()
        self.bytedance_provider = ByteDanceImageProvider()
        self.llm_helper = LLMHelperProvider(self.llm_service)
        self.public_asset_service = PublicAssetService()

    async def ensure_bootstrap_tools(self) -> None:
        """初始化默认工具数据。"""
        image_category = await self._ensure_category(slug="image", name="Image", icon="image", sort_order=1)
        text_category = await self._ensure_category(slug="text", name="Text", icon="text", sort_order=2)

        for definition in IMAGE_TOOL_DEFINITIONS:
            await self._ensure_tool(definition=definition, category=image_category, is_active=True)

        await self._ensure_tool(definition=TEXT_TOOL_DEFINITION, category=text_category, is_active=True)
        await self.session.commit()

    async def list_tools(self) -> list[ToolSummary]:
        tools = await self.tool_repo.list_active_tools()
        return [self._to_summary(tool) for tool in tools]

    async def get_tool_detail(self, slug: str) -> ToolDetail:
        tool = await self._get_tool_or_404(slug)
        return self._to_detail(tool)

    async def execute_tool_stream(
        self,
        *,
        user: User,
        tool_slug: str,
        payload: ToolExecuteRequest,
        request_id: str,
        request_base_url: str | None = None,
    ) -> AsyncGenerator[str, None]:
        tool = await self._get_tool_or_404(tool_slug)
        mode = str(tool.config.get("mode", "text"))
        if mode == "image":
            async for event in self._execute_image_tool_stream(
                user=user,
                tool=tool,
                payload=payload,
                request_id=request_id,
                request_base_url=request_base_url,
            ):
                yield event
            return

        prompt = payload.input.prompt
        if not prompt:
            error_payload = SSEErrorEvent(
                code="INVALID_INPUT",
                message="prompt is required for text tools",
                request_id=request_id,
            )
            yield encode_sse_event("error", error_payload.model_dump())
            return

        async for event in self.execute_text_generator_stream(
            user=user,
            tool_slug=tool.slug,
            prompt=prompt,
            model=payload.model,
            request_id=request_id,
        ):
            yield event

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
                image_count=0,
                resolution=None,
                cost=round((input_tokens + output_tokens) * 0.000002, 6),
            )
            await self.usage_repo.create(
                user_id=user.id,
                tool_id=tool.id,
                provider="openrouter" if selected_model == (settings.IMAGE_PROMPT_HELPER_MODEL or "") else "litellm",
                model=selected_model,
                input_tokens=usage.input_tokens,
                output_tokens=usage.output_tokens,
                image_count=usage.image_count,
                resolution=usage.resolution,
                routing_mode="primary",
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

    async def _execute_image_tool_stream(
        self,
        *,
        user: User,
        tool: Tool,
        payload: ToolExecuteRequest,
        request_id: str,
        request_base_url: str | None,
    ) -> AsyncGenerator[str, None]:
        tool_slug = tool.slug
        input_asset = payload.input.input_asset
        if input_asset is None:
            error_payload = SSEErrorEvent(
                code="INVALID_INPUT",
                message="input_asset is required for image tools",
                request_id=request_id,
            )
            yield encode_sse_event("error", error_payload.model_dump())
            return

        execution_config = self._get_execution_config(tool)
        selected_model = payload.model or str(
            execution_config.get("primary_model", tool.config.get("default_model", ""))
        )
        reserved_credits = settings.MIN_EXECUTION_CREDITS
        if user.credits < reserved_credits:
            error_payload = SSEErrorEvent(
                code="INSUFFICIENT_CREDITS",
                message=f"credits not enough, need at least {reserved_credits}",
                request_id=request_id,
            )
            yield encode_sse_event("error", error_payload.model_dump())
            return

        start_payload = SSEStartEvent(
            request_id=request_id,
            tool_slug=tool_slug,
            model=selected_model,
            started_at=datetime.now(tz=UTC).isoformat(),
        )
        yield encode_sse_event("start", start_payload.model_dump())

        image_request = self._build_image_execution_request(tool=tool, payload=payload)
        helper_result = await self._maybe_rewrite_prompt(tool=tool, request=image_request)
        if helper_result.prompt:
            image_request.prompt = helper_result.prompt

        start_perf = time.perf_counter()
        try:
            result = await self._execute_image_with_routing(
                tool=tool,
                request=image_request,
                model_override=payload.model,
                request_base_url=request_base_url,
            )
            latency_ms = int((time.perf_counter() - start_perf) * 1000)
            credits_after = max(user.credits - reserved_credits, 0)
            await self.user_repo.update_credits(user, credits_after)

            usage = SSEUsage(
                input_tokens=result.input_tokens + helper_result.input_tokens,
                output_tokens=result.output_tokens + helper_result.output_tokens,
                image_count=result.image_count,
                resolution=result.resolution,
                cost=result.cost,
            )
            await self.usage_repo.create(
                user_id=user.id,
                tool_id=tool.id,
                provider=result.provider,
                model=result.provider_model,
                input_tokens=usage.input_tokens,
                output_tokens=usage.output_tokens,
                image_count=usage.image_count,
                resolution=usage.resolution,
                routing_mode=result.routing_mode,
                cost=usage.cost,
                latency_ms=latency_ms,
                status="success",
                request_id=request_id,
            )
            await self.session.commit()

            done_payload = SSEDoneEvent(
                usage=usage,
                latency_ms=latency_ms,
                status="success",
                output_assets=[self._to_sse_asset(asset) for asset in result.output_assets],
                provider_trace=SSEProviderTrace(
                    provider=result.provider,
                    provider_model=result.provider_model,
                    routing_mode=result.routing_mode,
                ),
            )
            logger.info(
                "tool_execution_done",
                level="info",
                request_id=request_id,
                tool_slug=tool_slug,
                status="success",
                latency_ms=latency_ms,
                provider=result.provider,
                provider_model=result.provider_model,
                routing_mode=result.routing_mode,
            )
            yield encode_sse_event("done", done_payload.model_dump())
        except (ProviderExecutionError, ProviderNotConfiguredError) as exc:
            await self.session.rollback()
            latency_ms = int((time.perf_counter() - start_perf) * 1000)
            logger.error(
                "tool_execution_error",
                level="error",
                request_id=request_id,
                tool_slug=tool_slug,
                status="provider_error",
                latency_ms=latency_ms,
                error=str(exc),
            )
            error_payload = SSEErrorEvent(
                code="IMAGE_PROVIDER_FAILED",
                message=str(exc),
                request_id=request_id,
            )
            yield encode_sse_event("error", error_payload.model_dump())
        except Exception as exc:  # pragma: no cover - safety net
            await self.session.rollback()
            latency_ms = int((time.perf_counter() - start_perf) * 1000)
            logger.error(
                "tool_execution_error",
                level="error",
                request_id=request_id,
                tool_slug=tool_slug,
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

    async def _execute_image_with_routing(
        self,
        *,
        tool: Tool,
        request: ImageExecutionRequest,
        model_override: str | None,
        request_base_url: str | None,
    ) -> ImageExecutionResult:
        execution_config = self._get_execution_config(tool)
        tool_slug = tool.slug
        attempts: list[tuple[ProviderName, str, RoutingMode]] = []
        attempt_errors: list[tuple[ProviderName, Exception]] = []
        primary_provider = cast(ProviderName, execution_config.get("primary_provider", "fal"))
        primary_model = str(
            model_override or execution_config.get("primary_model", tool.config.get("default_model", ""))
        )
        attempts.append((primary_provider, primary_model, "primary"))

        fallback_provider = execution_config.get("fallback_provider")
        fallback_model = execution_config.get("fallback_model")
        if (
            isinstance(fallback_provider, str)
            and isinstance(fallback_model, str)
            and fallback_provider
            and fallback_model
        ):
            attempts.append((cast(ProviderName, fallback_provider), fallback_model, "fallback"))

        last_error: Exception | None = None
        for provider_name, provider_model, routing_mode in attempts:
            provider = self._resolve_image_provider(provider_name)
            prepared_request = self._prepare_image_request_for_provider(
                provider_name=provider_name,
                request=request,
                request_base_url=request_base_url,
            )
            try:
                return await provider.execute(
                    request=prepared_request,
                    provider_model=provider_model,
                    routing_mode=routing_mode,
                )
            except ProviderNotConfiguredError as exc:
                attempt_errors.append((provider_name, exc))
                last_error = exc
                logger.warning(
                    "image_provider_not_configured",
                    level="warning",
                    tool_slug=tool_slug,
                    provider=provider_name,
                    routing_mode=routing_mode,
                    error=str(exc),
                )
            except ProviderExecutionError as exc:
                attempt_errors.append((provider_name, exc))
                last_error = exc
                logger.warning(
                    "image_provider_failed",
                    level="warning",
                    tool_slug=tool_slug,
                    provider=provider_name,
                    routing_mode=routing_mode,
                    error=str(exc),
                )

        if last_error is not None:
            raise ProviderExecutionError(
                self._summarize_image_routing_failure(
                    request=request,
                    request_base_url=request_base_url,
                    attempt_errors=attempt_errors,
                    fallback_provider=cast(ProviderName | None, fallback_provider)
                    if isinstance(fallback_provider, str)
                    else None,
                )
            ) from last_error
        raise ProviderExecutionError("no provider configured for tool")

    async def _maybe_rewrite_prompt(
        self,
        *,
        tool: Tool,
        request: ImageExecutionRequest,
    ) -> PromptRewriteResult:
        execution_config = self._get_execution_config(tool)
        if not bool(execution_config.get("helper_enabled")):
            return PromptRewriteResult(prompt=request.prompt or "")

        try:
            return await self.llm_helper.rewrite_prompt(
                tool_slug=tool.slug,
                prompt=request.prompt,
                tool_options=request.tool_options,
            )
        except Exception as exc:
            logger.warning(
                "image_prompt_rewrite_failed",
                level="warning",
                tool_slug=tool.slug,
                error=str(exc),
            )
            return PromptRewriteResult(prompt=request.prompt or "")

    def _build_image_execution_request(
        self,
        *,
        tool: Tool,
        payload: ToolExecuteRequest,
    ) -> ImageExecutionRequest:
        execution_config = self._get_execution_config(tool)
        input_asset = payload.input.input_asset
        if input_asset is None:
            raise ProviderExecutionError("input asset is required")
        prompt = payload.input.prompt or cast(str | None, execution_config.get("default_prompt"))
        tool_options = cast(dict[str, Any], execution_config.get("default_tool_options", {})).copy()
        tool_options.update(payload.input.tool_options)
        return ImageExecutionRequest(
            tool_slug=tool.slug,
            prompt=prompt,
            negative_prompt=payload.input.negative_prompt,
            input_asset=ExecutionAsset(
                url=input_asset.url,
                role="input",
                mime_type=input_asset.mime_type,
                filename=input_asset.filename,
                width=input_asset.width,
                height=input_asset.height,
                size_bytes=input_asset.size_bytes,
            ),
            mask_asset=(
                ExecutionAsset(
                    url=payload.input.mask_asset.url,
                    role="mask",
                    mime_type=payload.input.mask_asset.mime_type,
                    filename=payload.input.mask_asset.filename,
                    width=payload.input.mask_asset.width,
                    height=payload.input.mask_asset.height,
                    size_bytes=payload.input.mask_asset.size_bytes,
                )
                if payload.input.mask_asset is not None
                else None
            ),
            tool_options=tool_options,
        )

    def _prepare_image_request_for_provider(
        self,
        *,
        provider_name: ProviderName,
        request: ImageExecutionRequest,
        request_base_url: str | None,
    ) -> ImageExecutionRequest:
        if provider_name != "bytedance":
            return request

        input_asset = self.public_asset_service.ensure_public_asset(
            asset=request.input_asset,
            request_base_url=request_base_url,
        )
        mask_asset = (
            self.public_asset_service.ensure_public_asset(
                asset=request.mask_asset,
                request_base_url=request_base_url,
            )
            if request.mask_asset is not None
            else None
        )
        return ImageExecutionRequest(
            tool_slug=request.tool_slug,
            prompt=request.prompt,
            negative_prompt=request.negative_prompt,
            input_asset=input_asset,
            mask_asset=mask_asset,
            tool_options=request.tool_options,
        )

    def _summarize_image_routing_failure(
        self,
        *,
        request: ImageExecutionRequest,
        request_base_url: str | None,
        attempt_errors: list[tuple[ProviderName, Exception]],
        fallback_provider: ProviderName | None,
    ) -> str:
        if not attempt_errors:
            return "image execution failed"

        if (
            request.input_asset.url.startswith("data:")
            and not self.public_asset_service.can_externalize_data_url(request_base_url)
            and any(
                provider_name == "bytedance" and "invalid url specified" in str(error).lower()
                for provider_name, error in attempt_errors
            )
        ):
            if fallback_provider == "fal":
                return (
                    "Local uploads for ByteDance official image tools need a publicly reachable image URL. "
                    "Set PUBLIC_ASSET_BASE_URL to a public tunnel URL, "
                    "or configure FAL_API_KEY so the fallback provider can accept uploads."
                )
            return (
                "Local uploads for ByteDance official image tools need a publicly reachable image URL. "
                "Set PUBLIC_ASSET_BASE_URL to a public tunnel URL before retrying."
            )

        if len(attempt_errors) == 1:
            return str(attempt_errors[0][1])

        joined = "; ".join(f"{provider_name}: {error}" for provider_name, error in attempt_errors)
        return joined

    def _resolve_image_provider(self, provider_name: ProviderName) -> FalImageProvider | ByteDanceImageProvider:
        if provider_name == "fal":
            return self.fal_provider
        if provider_name == "bytedance":
            return self.bytedance_provider
        raise ProviderExecutionError(f"unsupported image provider: {provider_name}")

    async def _ensure_category(self, *, slug: str, name: str, icon: str, sort_order: int) -> ToolCategory:
        category = await self.tool_repo.get_category_by_slug(slug)
        if category is None:
            return await self.tool_repo.create_category(slug=slug, name=name, icon=icon, sort_order=sort_order)

        category.name = name
        category.icon = icon
        category.sort_order = sort_order
        await self.session.flush()
        return category

    async def _ensure_tool(self, *, definition: dict[str, Any], category: ToolCategory, is_active: bool) -> Tool:
        tool = await self.tool_repo.get_by_slug(cast(str, definition["slug"]))
        config = cast(dict[str, Any], definition["config"])
        if tool is None:
            return await self.tool_repo.create_tool(
                slug=cast(str, definition["slug"]),
                name=cast(str, definition["name"]),
                description=cast(str, definition["description"]),
                category_id=category.id,
                config=config,
                is_active=is_active,
                sort_order=cast(int, definition["sort_order"]),
            )

        tool.name = cast(str, definition["name"])
        tool.description = cast(str, definition["description"])
        tool.category_id = category.id
        tool.config = config
        tool.is_active = is_active
        tool.sort_order = cast(int, definition["sort_order"])
        await self.session.flush()
        return tool

    async def _get_tool_or_404(self, slug: str) -> Tool:
        tool = await self.tool_repo.get_by_slug(slug)
        if tool is None or not tool.is_active:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="tool not found")
        return tool

    @staticmethod
    def _estimate_tokens(text: str) -> int:
        return max(1, ceil(len(text) / 4))

    @staticmethod
    def _get_execution_config(tool: Tool) -> dict[str, Any]:
        execution = tool.config.get("execution")
        if isinstance(execution, dict):
            return execution
        return {}

    @staticmethod
    def _to_summary(tool: Tool) -> ToolSummary:
        return ToolSummary(
            slug=tool.slug,
            name=tool.name,
            description=tool.description,
            category=tool.category.slug,
            mode=str(tool.config.get("mode", "text")),
            is_active=tool.is_active,
            sort_order=tool.sort_order,
        )

    @staticmethod
    def _to_detail(tool: Tool) -> ToolDetail:
        return ToolDetail(
            slug=tool.slug,
            name=tool.name,
            description=tool.description,
            category=tool.category.slug,
            mode=str(tool.config.get("mode", "text")),
            is_active=tool.is_active,
            sort_order=tool.sort_order,
            input_schema=cast(dict[str, Any], tool.config.get("input_schema", {})),
            default_model=str(tool.config.get("default_model", settings.DEFAULT_MODEL)),
        )

    @staticmethod
    def _to_sse_asset(asset: ExecutionAsset) -> SSEAsset:
        return SSEAsset(
            url=asset.url,
            role=asset.role,
            mime_type=asset.mime_type,
            filename=asset.filename,
            width=asset.width,
            height=asset.height,
            size_bytes=asset.size_bytes,
        )
