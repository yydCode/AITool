"""工具编排服务。"""

from __future__ import annotations

import asyncio
import time
from collections.abc import AsyncGenerator
from copy import deepcopy
from datetime import UTC, datetime
from math import ceil, sqrt
from typing import Any, cast

import structlog
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.i18n import DEFAULT_LOCALE, Locale, MessageKey, translate_message
from app.models import Tool, ToolCategory, User
from app.repositories import BillingRepository, ToolRepository, UsageRepository, UserRepository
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
from app.services.magic_eraser_image_service import (
    MagicEraserCompositePlan,
    MagicEraserImageService,
)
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
from app.services.public_asset_image_optimizer import PublicAssetOptimizationProfile
from app.services.public_asset_service import PublicAssetService
from app.services.sse import encode_sse_event

logger = structlog.get_logger()

_BYTEDANCE_EXPERIMENT_MODEL = "doubao-seedream-4-0-250828"
_ALL_IMAGE_TOOL_SLUGS = frozenset(
    {
        "background-remover",
        "image-upscaler",
        "magic-eraser",
        "change-background",
        "watermark-remover",
    }
)
_EXPERIMENTAL_BACKGROUND_REMOVER_PROMPT = (
    "Isolate the main subject from the original background. Remove only the background and keep the subject unchanged. "
    "Preserve the subject identity, pose, proportions, framing, colors, materials, textures, logos, labels, "
    "and all readable text. "
    "Preserve difficult boundaries and fine details including hair strands, fur, eyelashes, soft shadows, "
    "semi-transparent or transparent areas, reflections, thin lines, handles, holes, lace, glass edges, "
    "and glossy contours. "
    "Keep the full subject complete, including all attached accessories and thin extensions such as straps, "
    "handles, cords, ribbons, loops, and dangling parts. Never truncate or omit connected subject parts. "
    "Do not redraw, beautify, relight, restyle, crop, duplicate, deform, or invent any part of the subject. "
    "Place the isolated subject on a seamless, uniform pure white or very light neutral studio background with natural "
    "edge separation and a polished ecommerce cutout look. "
    "Do not add borders, frames, paper textures, decorative backdrops, props, surfaces, or extra objects."
)
_EXPERIMENTAL_UPSCALER_PROMPT = (
    "Enhance clarity and sharpness, preserve the original composition, subject identity, colors, "
    "and style, and improve fine details naturally without adding new objects or changing framing."
)
_EXPERIMENTAL_UPSCALER_DEFAULT_SIZE_BY_SCALE = {2: "1536x1536", 4: "2048x2048"}
_EXPERIMENTAL_BACKGROUND_REMOVER_FALLBACK_SIZE = "2048x2048"
_EXPERIMENTAL_BACKGROUND_REMOVER_MIN_LONG_EDGE = 2048
_EXPERIMENTAL_BACKGROUND_REMOVER_MIN_SHORT_EDGE = 1152
_BYTEDANCE_MIN_PIXELS = 921_600
_BYTEDANCE_MIN_DIMENSION = 512
_BYTEDANCE_MAX_DIMENSION = 4096
_BYTEDANCE_SIZE_STEP = 64
_BYTEDANCE_TRANSIENT_RETRY_ATTEMPTS = 2
_BYTEDANCE_TRANSIENT_RETRY_DELAY_SECONDS = 1.0
_EXPERIMENTAL_BACKGROUND_REMOVER_OPTIMIZE_PROMPT_OPTIONS = {"mode": "standard"}
_BACKGROUND_REMOVER_ALLOWED_OUTPUT_FORMATS = frozenset({"png", "webp"})
_BACKGROUND_REMOVER_ALLOWED_RECOGNITION_TYPES = frozenset({"general"})
_BACKGROUND_REMOVER_ALLOWED_EDGE_PROCESSING = frozenset({"auto"})
_BACKGROUND_REMOVER_DEFAULT_TOOL_OPTIONS: dict[str, Any] = {
    "output_format": "png",
    "recognition_type": "general",
    "edge_processing": "auto",
    "feather_strength": 30,
    "keep_original_size": True,
}
_BACKGROUND_REMOVER_FAL_OPTION_KEYS = frozenset({"output_format"})
_STRICT_MAGIC_ERASER_PROMPT = (
    "Remove only the user-specified target person or object from the image. "
    "Keep every other visible person, object, background element, readable text, logo, material, color, "
    "lighting detail, shadow, reflection, perspective, framing, and composition unchanged. "
    "Do not crop, zoom, reframe, resize, rotate, redraw, relight, recolor, restyle, beautify, erase extra "
    "content, duplicate subjects, or invent new objects. "
    "Reconstruct only the area previously occupied by the removed target by extending the immediately surrounding "
    "original scene, structures, and textures so the edit remains local and natural."
)
_MAGIC_ERASER_FALLBACK_SIZE = "1536x1536"
_MAGIC_ERASER_OPTIMIZE_PROMPT_OPTIONS = {"mode": "standard"}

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
                            "recognition_type": {"type": "string", "enum": ["general"]},
                            "edge_processing": {"type": "string", "enum": ["auto"]},
                            "feather_strength": {"type": "integer", "minimum": 0, "maximum": 100},
                            "keep_original_size": {"type": "boolean"},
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
                "default_tool_options": deepcopy(_BACKGROUND_REMOVER_DEFAULT_TOOL_OPTIONS),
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
                "fallback_provider": None,
                "fallback_model": None,
                "helper_enabled": False,
                "default_prompt": _STRICT_MAGIC_ERASER_PROMPT,
                "default_tool_options": {"output_format": "png"},
            },
        },
    },
    {
        "slug": "change-background",
        "name": "Change Background",
        "description": (
            "Swap backgrounds for product photography and polished marketing images without rebuilding the subject."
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

    def __init__(
        self,
        session: AsyncSession,
        llm_service: LLMService | None = None,
        *,
        locale: Locale = DEFAULT_LOCALE,
    ):
        self.session = session
        self.locale = locale
        self.tool_repo = ToolRepository(session)
        self.user_repo = UserRepository(session)
        self.usage_repo = UsageRepository(session)
        self.billing_repo = BillingRepository(session)
        self.llm_service = llm_service or LLMService()
        self.fal_provider = FalImageProvider()
        self.bytedance_provider = ByteDanceImageProvider()
        self.llm_helper = LLMHelperProvider(self.llm_service)
        self.magic_eraser_image_service = MagicEraserImageService()
        self.public_asset_service = PublicAssetService()

    def _message(self, message_key: MessageKey, **kwargs: str | int) -> str:
        """统一生成当前请求语言下的用户可见消息。"""
        return translate_message(message_key, locale=self.locale, **kwargs)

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
                message=self._message("prompt_required_for_text_tools"),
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
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=self._message("unsupported_tool"),
            )

        resolved_tool_slug = tool.slug
        selected_model = model or str(tool.config.get("default_model", settings.DEFAULT_MODEL))
        input_tokens = self._estimate_tokens(prompt)
        reserved_credits = max(settings.MIN_EXECUTION_CREDITS, ceil((input_tokens * 2) / 100))
        if user.credits < reserved_credits:
            payload = SSEErrorEvent(
                code="INSUFFICIENT_CREDITS",
                message=self._message("insufficient_credits", required_credits=reserved_credits),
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
            await self._deduct_credits_with_ledger(
                user=user,
                credits_to_deduct=credits_cost,
                request_id=request_id,
                tool_slug=resolved_tool_slug,
                memo="text tool execution credits deduction",
            )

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
        except ModelUnavailableError:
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
                message=self._message("model_unavailable"),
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
                message=self._message("execution_failed"),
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
                message=self._message("input_asset_required_for_image_tools"),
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
                message=self._message("insufficient_credits", required_credits=reserved_credits),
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
            await self._deduct_credits_with_ledger(
                user=user,
                credits_to_deduct=reserved_credits,
                request_id=request_id,
                tool_slug=tool_slug,
                memo="image tool execution credits deduction",
            )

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
                message=self._message("image_provider_failed"),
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
                message=self._message("execution_failed"),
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
        prepared_request = request
        composite_plan: MagicEraserCompositePlan | None = None
        if tool.slug == "magic-eraser" and request.mask_asset is not None:
            prepared_magic_eraser = await self.magic_eraser_image_service.prepare_local_edit(request)
            if prepared_magic_eraser is not None:
                prepared_request, composite_plan = prepared_magic_eraser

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
            provider_request = self._prepare_image_request_for_provider(
                provider_name=provider_name,
                request=prepared_request,
                request_base_url=request_base_url,
            )
            max_provider_attempts = self._max_provider_attempts(provider_name)
            for provider_attempt in range(1, max_provider_attempts + 1):
                try:
                    result = await provider.execute(
                        request=provider_request,
                        provider_model=provider_model,
                        routing_mode=routing_mode,
                    )
                    if composite_plan is not None and provider_name == "bytedance":
                        return await self.magic_eraser_image_service.composite_result(
                            plan=composite_plan,
                            provider_result=result,
                        )
                    return result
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
                    break
                except ProviderExecutionError as exc:
                    retryable = self._should_retry_provider_execution_error(
                        provider_name=provider_name,
                        error=exc,
                    )
                    if retryable and provider_attempt < max_provider_attempts:
                        logger.warning(
                            "image_provider_retrying",
                            level="warning",
                            tool_slug=tool_slug,
                            provider=provider_name,
                            routing_mode=routing_mode,
                            provider_attempt=provider_attempt,
                            max_provider_attempts=max_provider_attempts,
                            retry_delay_seconds=_BYTEDANCE_TRANSIENT_RETRY_DELAY_SECONDS,
                            error=str(exc),
                        )
                        await asyncio.sleep(_BYTEDANCE_TRANSIENT_RETRY_DELAY_SECONDS)
                        continue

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
                    break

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
        if tool.slug == "background-remover":
            tool_options = self._normalize_background_remover_tool_options(tool_options)
        request = ImageExecutionRequest(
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
        return self._adapt_image_request_for_tool(
            tool=tool,
            request=request,
            user_prompt=payload.input.prompt,
        )

    def _prepare_image_request_for_provider(
        self,
        *,
        provider_name: ProviderName,
        request: ImageExecutionRequest,
        request_base_url: str | None,
    ) -> ImageExecutionRequest:
        if provider_name == "fal" and request.tool_slug == "background-remover":
            return ImageExecutionRequest(
                tool_slug=request.tool_slug,
                prompt=request.prompt,
                negative_prompt=request.negative_prompt,
                input_asset=request.input_asset,
                mask_asset=request.mask_asset,
                tool_options={
                    key: value
                    for key, value in request.tool_options.items()
                    if key in _BACKGROUND_REMOVER_FAL_OPTION_KEYS
                },
            )

        if provider_name != "bytedance":
            return request

        optimization_profile = self._resolve_public_asset_optimization_profile(
            provider_name=provider_name,
            request=request,
        )
        input_asset = self.public_asset_service.ensure_public_asset_with_profile(
            asset=request.input_asset,
            request_base_url=request_base_url,
            optimization_profile=optimization_profile,
        )
        mask_asset = (
            self.public_asset_service.ensure_public_asset_with_profile(
                asset=request.mask_asset,
                request_base_url=request_base_url,
                optimization_profile=optimization_profile,
            )
            if request.mask_asset is not None
            else None
        )
        prepared_request = ImageExecutionRequest(
            tool_slug=request.tool_slug,
            prompt=request.prompt,
            negative_prompt=request.negative_prompt,
            input_asset=input_asset,
            mask_asset=mask_asset,
            tool_options=request.tool_options,
        )
        return self._adapt_bytedance_request_for_tool(request=prepared_request)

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

    def _adapt_image_request_for_tool(
        self,
        *,
        tool: Tool,
        request: ImageExecutionRequest,
        user_prompt: str | None,
    ) -> ImageExecutionRequest:
        if tool.slug == "magic-eraser":
            return ImageExecutionRequest(
                tool_slug=request.tool_slug,
                prompt=self._compose_magic_eraser_prompt(
                    user_prompt=user_prompt,
                    has_mask=request.mask_asset is not None,
                ),
                negative_prompt=request.negative_prompt,
                input_asset=request.input_asset,
                mask_asset=request.mask_asset,
                tool_options=request.tool_options,
            )

        if not self._is_all_image_tools_bytedance_experiment_enabled(tool):
            return request

        if tool.slug == "background-remover":
            tool_options = request.tool_options.copy()
            tool_options["size"] = self._resolve_bytedance_background_remover_size(input_asset=request.input_asset)
            tool_options["optimize_prompt_options"] = deepcopy(_EXPERIMENTAL_BACKGROUND_REMOVER_OPTIMIZE_PROMPT_OPTIONS)
            return ImageExecutionRequest(
                tool_slug=request.tool_slug,
                prompt=self._compose_experimental_background_prompt(request.prompt),
                negative_prompt=request.negative_prompt,
                input_asset=request.input_asset,
                mask_asset=request.mask_asset,
                tool_options=tool_options,
            )

        if tool.slug == "image-upscaler":
            tool_options = request.tool_options.copy()
            scale = self._coerce_upscale_scale(tool_options.get("scale"))
            tool_options["size"] = self._resolve_bytedance_size(
                input_asset=request.input_asset,
                scale=scale,
                fallback_size=_EXPERIMENTAL_UPSCALER_DEFAULT_SIZE_BY_SCALE.get(scale, "1536x1536"),
            )
            return ImageExecutionRequest(
                tool_slug=request.tool_slug,
                prompt=self._compose_experimental_upscaler_prompt(request.prompt, scale=scale),
                negative_prompt=request.negative_prompt,
                input_asset=request.input_asset,
                mask_asset=request.mask_asset,
                tool_options=tool_options,
            )

        return request

    def _adapt_bytedance_request_for_tool(
        self,
        *,
        request: ImageExecutionRequest,
    ) -> ImageExecutionRequest:
        if request.tool_slug != "magic-eraser":
            return request

        tool_options = request.tool_options.copy()
        if "size" not in tool_options:
            tool_options["size"] = self._resolve_bytedance_size(
                input_asset=request.input_asset,
                fallback_size=_MAGIC_ERASER_FALLBACK_SIZE,
            )
        if "optimize_prompt_options" not in tool_options:
            tool_options["optimize_prompt_options"] = deepcopy(_MAGIC_ERASER_OPTIMIZE_PROMPT_OPTIONS)

        return ImageExecutionRequest(
            tool_slug=request.tool_slug,
            prompt=request.prompt,
            negative_prompt=request.negative_prompt,
            input_asset=request.input_asset,
            mask_asset=request.mask_asset,
            tool_options=tool_options,
        )

    @staticmethod
    def _compose_experimental_background_prompt(prompt: str | None) -> str:
        if not prompt:
            return _EXPERIMENTAL_BACKGROUND_REMOVER_PROMPT
        return f"{_EXPERIMENTAL_BACKGROUND_REMOVER_PROMPT} Additional instruction: {prompt}"

    @staticmethod
    def _compose_magic_eraser_prompt(*, user_prompt: str | None, has_mask: bool) -> str:
        normalized_prompt = (user_prompt or "").strip()
        prompt_parts = [_STRICT_MAGIC_ERASER_PROMPT]
        if has_mask:
            prompt_parts.append(
                "Restrict all edits strictly to the masked region. Do not modify pixels outside the mask."
            )
        if normalized_prompt:
            prompt_parts.append(f"Target to remove: {normalized_prompt}")
        elif has_mask:
            prompt_parts.append("Target to remove: only the content inside the masked region.")
        return " ".join(prompt_parts)

    @staticmethod
    def _resolve_public_asset_optimization_profile(
        *,
        provider_name: ProviderName,
        request: ImageExecutionRequest,
    ) -> PublicAssetOptimizationProfile:
        """根据工具特性选择临时公开资源压缩档位。

        `magic-eraser` 已经先做局部裁剪, 再把结果贴回原图。
        因此它给 ByteDance 下载的只是局部视窗图, 可以接受更激进的压缩,
        用更小的公开文件换取更高的跨公网回拉成功率。
        """
        if provider_name == "bytedance" and request.tool_slug == "magic-eraser":
            return "aggressive"
        return "balanced"

    @staticmethod
    def _compose_experimental_upscaler_prompt(prompt: str | None, *, scale: int) -> str:
        base_prompt = (
            f"{_EXPERIMENTAL_UPSCALER_PROMPT} Target an output that feels like an approximate {scale}x upscale."
        )
        if not prompt:
            return base_prompt
        return f"{base_prompt} Additional instruction: {prompt}"

    @staticmethod
    def _coerce_upscale_scale(value: Any) -> int:
        if value in {2, 4}:
            return cast(int, value)
        return 2

    def _normalize_background_remover_tool_options(self, raw_options: dict[str, Any]) -> dict[str, Any]:
        """标准化背景移除参数, 保证前端新增控件都能稳定进入执行编排层。

        设计要点:
        1. 明确把非法值收敛到默认值, 避免 provider 侧收到未定义参数时随机失败;
        2. `feather_strength` 强制落在 [0, 100], 便于后续 provider 映射时保持一致语义;
        3. 始终返回固定键集合, 让链路埋点和回放更稳定。
        """
        options = deepcopy(_BACKGROUND_REMOVER_DEFAULT_TOOL_OPTIONS)

        output_format = raw_options.get("output_format")
        if isinstance(output_format, str):
            normalized_output_format = output_format.strip().lower()
            if normalized_output_format in _BACKGROUND_REMOVER_ALLOWED_OUTPUT_FORMATS:
                options["output_format"] = normalized_output_format

        recognition_type = raw_options.get("recognition_type")
        if isinstance(recognition_type, str):
            normalized_recognition_type = recognition_type.strip().lower()
            if normalized_recognition_type in _BACKGROUND_REMOVER_ALLOWED_RECOGNITION_TYPES:
                options["recognition_type"] = normalized_recognition_type

        edge_processing = raw_options.get("edge_processing")
        if isinstance(edge_processing, str):
            normalized_edge_processing = edge_processing.strip().lower()
            if normalized_edge_processing in _BACKGROUND_REMOVER_ALLOWED_EDGE_PROCESSING:
                options["edge_processing"] = normalized_edge_processing

        raw_feather_strength = raw_options.get("feather_strength")
        feather_strength = self._to_int_or_none(raw_feather_strength)
        if feather_strength is not None:
            options["feather_strength"] = max(0, min(100, feather_strength))

        raw_keep_original_size = raw_options.get("keep_original_size")
        keep_original_size = self._to_bool_or_none(raw_keep_original_size)
        if keep_original_size is not None:
            options["keep_original_size"] = keep_original_size

        return options

    @staticmethod
    def _to_int_or_none(value: Any) -> int | None:
        if isinstance(value, bool):
            return None
        if isinstance(value, int):
            return value
        if isinstance(value, float):
            return int(value)
        if isinstance(value, str):
            try:
                return int(value.strip())
            except ValueError:
                return None
        return None

    @staticmethod
    def _to_bool_or_none(value: Any) -> bool | None:
        if isinstance(value, bool):
            return value
        if isinstance(value, str):
            normalized = value.strip().lower()
            if normalized in {"true", "1", "yes", "on"}:
                return True
            if normalized in {"false", "0", "no", "off"}:
                return False
        return None

    def _resolve_bytedance_size(
        self,
        *,
        input_asset: ExecutionAsset,
        fallback_size: str,
        scale: int = 1,
    ) -> str:
        if input_asset.width is None or input_asset.height is None:
            return fallback_size

        return self._normalize_bytedance_size(
            width=input_asset.width * scale,
            height=input_asset.height * scale,
        )

    def _resolve_bytedance_background_remover_size(
        self,
        *,
        input_asset: ExecutionAsset,
    ) -> str:
        if input_asset.width is None or input_asset.height is None:
            return _EXPERIMENTAL_BACKGROUND_REMOVER_FALLBACK_SIZE

        return self._normalize_bytedance_quality_size(
            width=input_asset.width,
            height=input_asset.height,
            min_long_edge=_EXPERIMENTAL_BACKGROUND_REMOVER_MIN_LONG_EDGE,
            min_short_edge=_EXPERIMENTAL_BACKGROUND_REMOVER_MIN_SHORT_EDGE,
        )

    @staticmethod
    def _normalize_bytedance_size(*, width: int, height: int) -> str:
        normalized_width = ToolService._normalize_bytedance_dimension(width)
        normalized_height = ToolService._normalize_bytedance_dimension(height)

        pixels = normalized_width * normalized_height
        if pixels < _BYTEDANCE_MIN_PIXELS:
            scale = sqrt(_BYTEDANCE_MIN_PIXELS / pixels)
            normalized_width = ToolService._normalize_bytedance_dimension(normalized_width * scale)
            normalized_height = ToolService._normalize_bytedance_dimension(normalized_height * scale)

        while normalized_width * normalized_height < _BYTEDANCE_MIN_PIXELS:
            if normalized_width <= normalized_height and normalized_width < _BYTEDANCE_MAX_DIMENSION:
                normalized_width = min(_BYTEDANCE_MAX_DIMENSION, normalized_width + _BYTEDANCE_SIZE_STEP)
                continue
            if normalized_height < _BYTEDANCE_MAX_DIMENSION:
                normalized_height = min(_BYTEDANCE_MAX_DIMENSION, normalized_height + _BYTEDANCE_SIZE_STEP)
                continue
            break

        return f"{normalized_width}x{normalized_height}"

    @staticmethod
    def _normalize_bytedance_quality_size(
        *,
        width: int,
        height: int,
        min_long_edge: int,
        min_short_edge: int,
    ) -> str:
        long_edge = max(width, height)
        short_edge = min(width, height)
        scale = max(min_long_edge / long_edge, min_short_edge / short_edge, 1.0)

        scaled_width = width * scale
        scaled_height = height * scale
        max_scaled_edge = max(scaled_width, scaled_height)
        if max_scaled_edge > _BYTEDANCE_MAX_DIMENSION:
            scale_down = _BYTEDANCE_MAX_DIMENSION / max_scaled_edge
            scaled_width *= scale_down
            scaled_height *= scale_down

        normalized_width = ToolService._normalize_bytedance_dimension(scaled_width)
        normalized_height = ToolService._normalize_bytedance_dimension(scaled_height)
        return f"{normalized_width}x{normalized_height}"

    @staticmethod
    def _normalize_bytedance_dimension(value: float) -> int:
        clamped = max(_BYTEDANCE_MIN_DIMENSION, min(_BYTEDANCE_MAX_DIMENSION, value))
        rounded_up = int(ceil(clamped / _BYTEDANCE_SIZE_STEP) * _BYTEDANCE_SIZE_STEP)
        return max(_BYTEDANCE_MIN_DIMENSION, min(_BYTEDANCE_MAX_DIMENSION, rounded_up))

    @staticmethod
    def _max_provider_attempts(provider_name: ProviderName) -> int:
        if provider_name == "bytedance":
            return _BYTEDANCE_TRANSIENT_RETRY_ATTEMPTS
        return 1

    @staticmethod
    def _should_retry_provider_execution_error(
        *,
        provider_name: ProviderName,
        error: ProviderExecutionError,
    ) -> bool:
        if provider_name != "bytedance":
            return False

        message = str(error).lower()
        return "timeout while downloading url=" in message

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
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=self._message("tool_not_found"),
            )
        return tool

    @staticmethod
    def _estimate_tokens(text: str) -> int:
        return max(1, ceil(len(text) / 4))

    def _get_effective_tool_config(self, tool: Tool) -> dict[str, Any]:
        config = deepcopy(tool.config)
        if not isinstance(config, dict):
            return {}

        if not self._is_all_image_tools_bytedance_experiment_enabled(tool):
            return config

        execution = config.get("execution")
        if not isinstance(execution, dict):
            execution = {}

        execution.update(
            {
                "primary_provider": "bytedance",
                "primary_model": _BYTEDANCE_EXPERIMENT_MODEL,
                "fallback_provider": None,
                "fallback_model": None,
            }
        )

        if tool.slug == "background-remover":
            execution.update(
                {
                    "helper_enabled": False,
                    "default_prompt": _EXPERIMENTAL_BACKGROUND_REMOVER_PROMPT,
                    "default_tool_options": {
                        **deepcopy(_BACKGROUND_REMOVER_DEFAULT_TOOL_OPTIONS),
                        "optimize_prompt_options": deepcopy(_EXPERIMENTAL_BACKGROUND_REMOVER_OPTIMIZE_PROMPT_OPTIONS),
                    },
                }
            )
        elif tool.slug == "image-upscaler":
            execution.update(
                {
                    "helper_enabled": False,
                    "default_prompt": self._compose_experimental_upscaler_prompt(None, scale=2),
                    "default_tool_options": {"scale": 2},
                }
            )
        elif tool.slug == "magic-eraser":
            execution.update(
                {
                    "helper_enabled": False,
                    "default_prompt": _STRICT_MAGIC_ERASER_PROMPT,
                    "default_tool_options": {"output_format": "png"},
                }
            )

        config["execution"] = execution
        config["default_model"] = _BYTEDANCE_EXPERIMENT_MODEL
        return config

    def _is_all_image_tools_bytedance_experiment_enabled(self, tool: Tool) -> bool:
        return settings.EXPERIMENT_ALL_IMAGE_TOOLS_WITH_BYTEDANCE and tool.slug in _ALL_IMAGE_TOOL_SLUGS

    def _get_execution_config(self, tool: Tool) -> dict[str, Any]:
        execution = self._get_effective_tool_config(tool).get("execution")
        if isinstance(execution, dict):
            return execution
        return {}

    async def _deduct_credits_with_ledger(
        self,
        *,
        user: User,
        credits_to_deduct: int,
        request_id: str,
        tool_slug: str,
        memo: str,
    ) -> None:
        """
        统一处理执行扣费与账本写入, 保证每次扣费都能追溯。

        设计约束:
        1. `request_id` 作为幂等主键, 避免请求重放导致重复扣费;
        2. 扣费与账本在同一事务中执行, 避免“余额已变但无流水”的不一致;
        3. 扣费流水使用负 delta, 和充值流水保持统一语义。
        """
        if credits_to_deduct <= 0:
            return

        idempotency_key = f"usage:deduct:{request_id}"
        existing = await self.billing_repo.get_credit_ledger_by_idempotency_key(idempotency_key)
        if existing is not None:
            return

        balance_after = max(user.credits - credits_to_deduct, 0)
        await self.user_repo.update_credits(user, balance_after)
        await self.billing_repo.create_credit_ledger(
            user_id=user.id,
            delta=-credits_to_deduct,
            balance_after=balance_after,
            reason="tool_execution",
            source_type="tool_execute",
            source_ref=request_id,
            idempotency_key=idempotency_key,
            memo=f"{memo}; tool_slug={tool_slug}",
        )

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

    def _to_detail(self, tool: Tool) -> ToolDetail:
        effective_config = self._get_effective_tool_config(tool)
        return ToolDetail(
            slug=tool.slug,
            name=tool.name,
            description=tool.description,
            category=tool.category.slug,
            mode=str(tool.config.get("mode", "text")),
            is_active=tool.is_active,
            sort_order=tool.sort_order,
            input_schema=cast(dict[str, Any], effective_config.get("input_schema", {})),
            default_model=str(effective_config.get("default_model", settings.DEFAULT_MODEL)),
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
