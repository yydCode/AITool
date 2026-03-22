"""Fal 图片供应商适配。"""

from __future__ import annotations

from typing import Any

import httpx

from app.config import settings
from app.services.providers.base import ImageProvider
from app.services.providers.models import (
    ImageExecutionRequest,
    ImageExecutionResult,
    ProviderExecutionError,
    ProviderNotConfiguredError,
    RoutingMode,
)


class FalImageProvider(ImageProvider):
    """Fal 同步执行适配。"""

    def __init__(self) -> None:
        self.api_key = settings.FAL_API_KEY
        self.base_url = settings.FAL_API_BASE_URL.rstrip("/")
        self.timeout_seconds = settings.IMAGE_PROVIDER_TIMEOUT_SECONDS

    async def execute(
        self,
        *,
        request: ImageExecutionRequest,
        provider_model: str,
        routing_mode: RoutingMode,
    ) -> ImageExecutionResult:
        if not self.api_key:
            raise ProviderNotConfiguredError("FAL_API_KEY is not configured")

        payload = self._build_payload(request)
        async with httpx.AsyncClient(timeout=httpx.Timeout(self.timeout_seconds, connect=10.0)) as client:
            response = await client.post(
                f"{self.base_url}/{provider_model}",
                headers={
                    "Authorization": f"Key {self.api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )

        self.raise_for_status(response, provider="fal")
        data = _safe_json(response)
        assets = self.extract_assets(data)
        if not assets:
            raise ProviderExecutionError("fal response did not contain output assets")

        return ImageExecutionResult(
            output_assets=assets,
            provider="fal",
            provider_model=provider_model,
            routing_mode=routing_mode,
            cost=self.extract_cost(data),
            image_count=len(assets),
            resolution=self.resolution_from_assets(assets),
            raw_response=data,
        )

    @staticmethod
    def _build_payload(request: ImageExecutionRequest) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "image_url": request.input_asset.url,
            **request.tool_options,
        }
        if request.prompt:
            payload["prompt"] = request.prompt
        if request.negative_prompt:
            payload["negative_prompt"] = request.negative_prompt
        if request.mask_asset is not None:
            payload["mask_url"] = request.mask_asset.url
        return payload


def _safe_json(response: httpx.Response) -> dict[str, Any]:
    payload = response.json()
    if not isinstance(payload, dict):
        raise ProviderExecutionError("fal returned a non-object payload")
    return payload
