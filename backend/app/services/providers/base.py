"""图片供应商基础能力。"""

from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Iterable
from typing import Any

import httpx

from app.services.providers.models import (
    ExecutionAsset,
    ImageExecutionRequest,
    ImageExecutionResult,
    ProviderExecutionError,
    RoutingMode,
)


class ImageProvider(ABC):
    """图片供应商接口。"""

    @abstractmethod
    async def execute(
        self,
        *,
        request: ImageExecutionRequest,
        provider_model: str,
        routing_mode: RoutingMode,
    ) -> ImageExecutionResult:
        """执行图片任务。"""

    @staticmethod
    def extract_assets(payload: Any) -> list[ExecutionAsset]:
        """尽量从供应商原始响应中提取图片资源。"""
        found: list[ExecutionAsset] = []
        seen_urls: set[str] = set()

        def visit(value: Any) -> None:
            if isinstance(value, dict):
                url = value.get("url") or value.get("image_url") or value.get("image")
                if isinstance(url, str) and url and url not in seen_urls:
                    found.append(
                        ExecutionAsset(
                            url=url,
                            role="output",
                            mime_type=_string_or_none(value.get("mime_type")),
                            filename=_string_or_none(value.get("filename")),
                            width=_int_or_none(value.get("width")),
                            height=_int_or_none(value.get("height")),
                            size_bytes=_int_or_none(value.get("size") or value.get("size_bytes")),
                        )
                    )
                    seen_urls.add(url)

                for nested in value.values():
                    visit(nested)
                return

            if isinstance(value, list):
                for item in value:
                    visit(item)

        visit(payload)
        return found

    @staticmethod
    def extract_cost(payload: dict[str, Any]) -> float:
        """从供应商响应中提取成本。"""
        candidates: Iterable[Any] = (
            payload.get("cost"),
            payload.get("estimated_cost"),
            (payload.get("usage") or {}).get("cost") if isinstance(payload.get("usage"), dict) else None,
        )
        for candidate in candidates:
            if isinstance(candidate, (int, float)):
                return float(candidate)
            if isinstance(candidate, str):
                try:
                    return float(candidate)
                except ValueError:
                    continue
        return 0.0

    @staticmethod
    def resolution_from_assets(assets: list[ExecutionAsset]) -> str | None:
        for asset in assets:
            if asset.width and asset.height:
                return f"{asset.width}x{asset.height}"
        return None

    @staticmethod
    def raise_for_status(response: httpx.Response, *, provider: str) -> None:
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:  # pragma: no cover - exercised via service tests
            message = response.text.strip() or f"{provider} request failed"
            raise ProviderExecutionError(message) from exc


def _string_or_none(value: Any) -> str | None:
    return value if isinstance(value, str) and value else None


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
