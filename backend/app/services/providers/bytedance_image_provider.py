"""ByteDance 图片供应商适配."""

from __future__ import annotations

from typing import Any

import httpx
import structlog

from app.config import settings
from app.services.providers.base import ImageProvider
from app.services.providers.models import (
    ExecutionAsset,
    ImageExecutionRequest,
    ImageExecutionResult,
    ProviderExecutionError,
    ProviderNotConfiguredError,
    RoutingMode,
)

logger = structlog.get_logger()

_DEFAULT_RESPONSE_FORMAT = "url"
_DEFAULT_SIZE = "1024x1024"
_OFFICIAL_IMAGE_ENDPOINT = "/images/generations"
_SEEDREAM_4_PREFIX = "doubao-seedream-4-0"


class ByteDanceImageProvider(ImageProvider):
    """字节官方图片服务适配.

    当前实现对接火山方舟官方图片生成/编辑接口:
    - 默认基址: `https://ark.cn-beijing.volces.com/api/v3`
    - 默认路径: `/images/generations`

    参考官方资料:
    - 火山方舟图片模型 API 文档
    - SeedEdit 3.0 官方教程 (Python 示例使用 `images.generate`)
    """

    def __init__(self) -> None:
        base_url = settings.BYTEDANCE_IMAGE_BASE_URL.rstrip("/")
        self.api_url = settings.BYTEDANCE_IMAGE_API_URL or f"{base_url}{_OFFICIAL_IMAGE_ENDPOINT}"
        self.api_key = settings.BYTEDANCE_IMAGE_API_KEY
        self.timeout_seconds = settings.IMAGE_PROVIDER_TIMEOUT_SECONDS

    async def execute(
        self,
        *,
        request: ImageExecutionRequest,
        provider_model: str,
        routing_mode: RoutingMode,
    ) -> ImageExecutionResult:
        if not self.api_key:
            raise ProviderNotConfiguredError("BYTEDANCE_IMAGE_API_KEY is not configured")

        payload = self._build_payload(request=request, provider_model=provider_model)

        async with httpx.AsyncClient(timeout=httpx.Timeout(self.timeout_seconds, connect=10.0)) as client:
            response = await client.post(
                self.api_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )

        self.raise_for_status(response, provider="bytedance")
        data = _safe_json(response)
        assets = _extract_official_assets(data=data, size_hint=_string_or_none(payload.get("size")))
        if not assets:
            assets = self.extract_assets(data)
        if not assets:
            raise ProviderExecutionError("bytedance response did not contain output assets")

        usage = data.get("usage")
        input_tokens = 0
        output_tokens = 0
        if isinstance(usage, dict):
            input_tokens = _int_or_zero(usage.get("input_tokens"))
            output_tokens = _int_or_zero(usage.get("output_tokens"))

        return ImageExecutionResult(
            output_assets=assets,
            provider="bytedance",
            provider_model=provider_model,
            routing_mode=routing_mode,
            cost=self.extract_cost(data),
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            image_count=len(assets),
            resolution=self.resolution_from_assets(assets),
            raw_response=data,
        )

    def _build_payload(self, *, request: ImageExecutionRequest, provider_model: str) -> dict[str, Any]:
        normalized_image = _normalize_image_input(request.input_asset.url)
        image_payload: str | list[str] = (
            [normalized_image] if _uses_seedream_4_image_array(provider_model) else normalized_image
        )

        payload: dict[str, Any] = {
            "model": provider_model,
            "prompt": request.prompt or "",
            "image": image_payload,
            "response_format": _DEFAULT_RESPONSE_FORMAT,
            "size": _string_or_none(request.tool_options.get("size")) or _DEFAULT_SIZE,
            # 工具站默认不为输出图添加供应商水印.
            "watermark": _bool_or_default(request.tool_options.get("watermark"), default=False),
        }

        seed = _int_or_none(request.tool_options.get("seed"))
        if seed is not None:
            payload["seed"] = seed

        guidance_scale = _float_or_none(request.tool_options.get("guidance_scale"))
        if guidance_scale is not None:
            payload["guidance_scale"] = guidance_scale

        sequential_image_generation = _bool_or_none(request.tool_options.get("sequential_image_generation"))
        if sequential_image_generation is not None:
            payload["sequential_image_generation"] = sequential_image_generation

        optimize_prompt_options = _optimize_prompt_options_or_none(request.tool_options.get("optimize_prompt_options"))
        if optimize_prompt_options is not None:
            payload["optimize_prompt_options"] = optimize_prompt_options

        if request.mask_asset is not None:
            logger.warning(
                "bytedance_mask_asset_ignored",
                tool_slug=request.tool_slug,
            )

        return payload


def _safe_json(response: httpx.Response) -> dict[str, Any]:
    payload = response.json()
    if not isinstance(payload, dict):
        raise ProviderExecutionError("bytedance returned a non-object payload")
    return payload


def _uses_seedream_4_image_array(provider_model: str) -> bool:
    return provider_model.startswith(_SEEDREAM_4_PREFIX)


def _normalize_image_input(value: str) -> str:
    if value.startswith("data:") and "," in value:
        header, encoded = value.split(",", 1)
        if ";base64" in header:
            return encoded
    return value


def _extract_official_assets(*, data: dict[str, Any], size_hint: str | None) -> list[ExecutionAsset]:
    items = data.get("data")
    if not isinstance(items, list):
        return []

    width, height = _size_from_string(size_hint)
    assets: list[ExecutionAsset] = []

    for item in items:
        if not isinstance(item, dict):
            continue

        url = _string_or_none(item.get("url"))
        if url:
            assets.append(
                ExecutionAsset(
                    url=url,
                    role="output",
                    mime_type=_string_or_none(item.get("mime_type")),
                    filename=_string_or_none(item.get("filename")),
                    width=_int_or_none(item.get("width")) or width,
                    height=_int_or_none(item.get("height")) or height,
                    size_bytes=_int_or_none(item.get("size") or item.get("size_bytes")),
                )
            )
            continue

        b64_json = _string_or_none(item.get("b64_json"))
        if b64_json:
            assets.append(
                ExecutionAsset(
                    url=f"data:image/png;base64,{b64_json}",
                    role="output",
                    mime_type="image/png",
                    width=_int_or_none(item.get("width")) or width,
                    height=_int_or_none(item.get("height")) or height,
                )
            )

    return assets


def _size_from_string(value: str | None) -> tuple[int | None, int | None]:
    if not value or "x" not in value:
        return None, None

    raw_width, raw_height = value.lower().split("x", 1)
    width = _int_or_none(raw_width)
    height = _int_or_none(raw_height)
    return width, height


def _string_or_none(value: Any) -> str | None:
    return value if isinstance(value, str) and value else None


def _int_or_zero(value: Any) -> int:
    if isinstance(value, bool):
        return 0
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(value)
    if isinstance(value, str):
        try:
            return int(value)
        except ValueError:
            return 0
    return 0


def _int_or_none(value: Any) -> int | None:
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(value)
    if isinstance(value, str):
        try:
            return int(value)
        except ValueError:
            return None
    return None


def _float_or_none(value: Any) -> float | None:
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        try:
            return float(value)
        except ValueError:
            return None
    return None


def _optimize_prompt_options_or_none(value: Any) -> dict[str, str] | None:
    if not isinstance(value, dict):
        return None

    mode = value.get("mode")
    if isinstance(mode, str) and mode:
        return {"mode": mode}
    return None


def _bool_or_none(value: Any) -> bool | None:
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        lowered = value.strip().lower()
        if lowered in {"true", "1", "yes"}:
            return True
        if lowered in {"false", "0", "no"}:
            return False
    return None


def _bool_or_default(value: Any, *, default: bool) -> bool:
    parsed = _bool_or_none(value)
    if parsed is None:
        return default
    return parsed
