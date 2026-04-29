"""APIMart GPT Image 2 供应商适配。"""

from __future__ import annotations

import base64
import binascii
import mimetypes
from dataclasses import dataclass
from typing import Any
from urllib.parse import unquote_to_bytes

import httpx

from app.config import settings
from app.services.providers.models import (
    ExecutionAsset,
    ImageExecutionRequest,
    ProviderExecutionError,
    ProviderNotConfiguredError,
)

_UPLOAD_PATH = "/uploads/images"
_GENERATION_PATH = "/images/generations"
_TASK_PATH_PREFIX = "/tasks/"


@dataclass(slots=True)
class ApimartSubmittedTask:
    provider_task_id: str
    raw_response: dict[str, Any]


@dataclass(slots=True)
class ApimartPolledTask:
    status: str
    output_assets: list[ExecutionAsset]
    cost: float
    raw_response: dict[str, Any]


class ApimartGptImageProvider:
    """APIMart 的 GPT Image 2 图片生成与编辑适配。"""

    def __init__(self) -> None:
        self.api_key = settings.APIMART_API_KEY
        self.base_url = settings.APIMART_BASE_URL.rstrip("/")
        self.timeout_seconds = settings.IMAGE_PROVIDER_TIMEOUT_SECONDS

    async def submit(
        self,
        *,
        request: ImageExecutionRequest,
        provider_model: str,
    ) -> ApimartSubmittedTask:
        if not self.api_key:
            raise ProviderNotConfiguredError("APIMART_API_KEY is not configured")

        input_image_urls = await self._collect_input_image_urls(request)
        mask_url = await self._ensure_remote_asset_url(request.mask_asset) if request.mask_asset is not None else None
        payload = self._build_generation_payload(
            request=request,
            provider_model=provider_model,
            input_image_urls=input_image_urls,
            mask_url=mask_url,
        )

        async with httpx.AsyncClient(timeout=httpx.Timeout(self.timeout_seconds, connect=10.0)) as client:
            response = await client.post(
                f"{self.base_url}{_GENERATION_PATH}",
                headers=self._headers(),
                json=payload,
            )

        self._raise_for_status(response)
        data = self._safe_json(response)
        provider_task_id = self._extract_task_id(data)
        if provider_task_id is None:
            raise ProviderExecutionError("apimart response did not contain task id")
        return ApimartSubmittedTask(provider_task_id=provider_task_id, raw_response=data)

    async def poll(self, *, provider_task_id: str) -> ApimartPolledTask:
        if not self.api_key:
            raise ProviderNotConfiguredError("APIMART_API_KEY is not configured")

        async with httpx.AsyncClient(timeout=httpx.Timeout(self.timeout_seconds, connect=10.0)) as client:
            response = await client.get(
                f"{self.base_url}{_TASK_PATH_PREFIX}{provider_task_id}",
                headers=self._headers(),
            )

        self._raise_for_status(response)
        data = self._safe_json(response)
        status = self._extract_status(data)
        if status is None:
            raise ProviderExecutionError("apimart task status is missing")

        if status in {"done", "success"}:
            assets = self._extract_assets(data)
            if not assets:
                raise ProviderExecutionError("apimart task completed without output assets")
            return ApimartPolledTask(
                status="done",
                output_assets=assets,
                cost=self._extract_cost(data),
                raw_response=data,
            )

        if status in {"error", "failed", "cancelled"}:
            message = self._extract_error_message(data) or "apimart task failed"
            raise ProviderExecutionError(message)

        return ApimartPolledTask(status=status, output_assets=[], cost=0.0, raw_response=data)

    async def _collect_input_image_urls(self, request: ImageExecutionRequest) -> list[str]:
        urls: list[str] = []
        if request.input_asset.url:
            urls.append(await self._ensure_remote_asset_url(request.input_asset))

        reference_assets = request.tool_options.get("reference_assets")
        if isinstance(reference_assets, list):
            for item in reference_assets:
                if not isinstance(item, dict):
                    continue
                raw_url = item.get("url")
                if not isinstance(raw_url, str) or not raw_url:
                    continue
                urls.append(
                    await self._ensure_remote_asset_url(
                        ExecutionAsset(
                            url=raw_url,
                            role="input",
                            mime_type=item.get("mime_type") if isinstance(item.get("mime_type"), str) else None,
                            filename=item.get("filename") if isinstance(item.get("filename"), str) else None,
                        )
                    )
                )

        return urls

    async def _ensure_remote_asset_url(self, asset: ExecutionAsset) -> str:
        if asset.url.startswith("http://") or asset.url.startswith("https://"):
            return asset.url

        mime_type, payload = _decode_data_url(asset.url)
        suffix = mimetypes.guess_extension(asset.mime_type or mime_type, strict=False) or ".png"
        filename = asset.filename or f"apimart-upload{suffix}"

        async with httpx.AsyncClient(timeout=httpx.Timeout(self.timeout_seconds, connect=10.0)) as client:
            response = await client.post(
                f"{self.base_url}{_UPLOAD_PATH}",
                headers={"Authorization": f"Bearer {self.api_key}"},
                files={"file": (filename, payload, asset.mime_type or mime_type)},
            )

        self._raise_for_status(response)
        data = self._safe_json(response)
        uploaded_url = self._extract_uploaded_url(data)
        if uploaded_url is None:
            raise ProviderExecutionError("apimart upload did not return file url")
        return uploaded_url

    def _build_generation_payload(
        self,
        *,
        request: ImageExecutionRequest,
        provider_model: str,
        input_image_urls: list[str],
        mask_url: str | None,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "model": provider_model,
            "prompt": request.prompt or "",
            "size": request.tool_options.get("size", "1536x1024"),
            "quality": request.tool_options.get("quality", "high"),
            "n": 1,
        }
        if input_image_urls:
            payload["image_urls"] = input_image_urls
        if mask_url:
            payload["mask_url"] = mask_url
        if request.negative_prompt:
            payload["negative_prompt"] = request.negative_prompt
        return payload

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    @staticmethod
    def _raise_for_status(response: httpx.Response) -> None:
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            detail = response.text.strip() or "apimart request failed"
            raise ProviderExecutionError(detail) from exc

    @staticmethod
    def _safe_json(response: httpx.Response) -> dict[str, Any]:
        payload = response.json()
        if not isinstance(payload, dict):
            raise ProviderExecutionError("apimart returned a non-object payload")
        return payload

    @staticmethod
    def _extract_task_id(payload: dict[str, Any]) -> str | None:
        for key in ("task_id", "id"):
            value = payload.get(key)
            if isinstance(value, str) and value:
                return value

        data = payload.get("data")
        if isinstance(data, dict):
            for key in ("task_id", "id"):
                value = data.get(key)
                if isinstance(value, str) and value:
                    return value
        return None

    @staticmethod
    def _extract_uploaded_url(payload: dict[str, Any]) -> str | None:
        for container in (payload, payload.get("data")):
            if not isinstance(container, dict):
                continue
            for key in ("url", "file_url", "image_url"):
                value = container.get(key)
                if isinstance(value, str) and value:
                    return value
        return None

    @staticmethod
    def _extract_status(payload: dict[str, Any]) -> str | None:
        candidates = (
            payload.get("status"),
            payload.get("task_status"),
            payload.get("state"),
            payload.get("task", {}).get("status") if isinstance(payload.get("task"), dict) else None,
            payload.get("data", {}).get("status") if isinstance(payload.get("data"), dict) else None,
        )
        for candidate in candidates:
            if isinstance(candidate, str) and candidate:
                lowered = candidate.lower()
                if lowered in {"completed", "succeeded", "success"}:
                    return "done"
                if lowered in {"queued", "pending"}:
                    return "queued"
                if lowered in {"running", "in_progress", "processing"}:
                    return "running"
                if lowered in {"failed", "error", "cancelled"}:
                    return "error"
                return lowered
        return None

    @staticmethod
    def _extract_assets(payload: dict[str, Any]) -> list[ExecutionAsset]:
        assets: list[ExecutionAsset] = []
        candidates: list[Any] = []
        for key in ("images", "output", "outputs", "data", "result"):
            value = payload.get(key)
            if isinstance(value, list):
                candidates.extend(value)
            elif isinstance(value, dict):
                nested = value.get("images")
                if isinstance(nested, list):
                    candidates.extend(nested)
                nested_output = value.get("output")
                if isinstance(nested_output, list):
                    candidates.extend(nested_output)

        for item in candidates:
            if not isinstance(item, dict):
                continue
            url = item.get("url")
            if isinstance(url, str) and url:
                assets.append(
                    ExecutionAsset(
                        url=url,
                        role="output",
                        mime_type=item.get("mime_type") if isinstance(item.get("mime_type"), str) else None,
                        filename=item.get("filename") if isinstance(item.get("filename"), str) else None,
                        width=item.get("width") if isinstance(item.get("width"), int) else None,
                        height=item.get("height") if isinstance(item.get("height"), int) else None,
                        size_bytes=item.get("size_bytes") if isinstance(item.get("size_bytes"), int) else None,
                    )
                )
        return assets

    @staticmethod
    def _extract_cost(payload: dict[str, Any]) -> float:
        usage = payload.get("usage")
        if isinstance(usage, dict):
            for key in ("cost", "total_cost"):
                value = usage.get(key)
                if isinstance(value, (int, float)):
                    return float(value)
        return 0.0

    @staticmethod
    def _extract_error_message(payload: dict[str, Any]) -> str | None:
        for container in (payload, payload.get("error"), payload.get("data")):
            if not isinstance(container, dict):
                continue
            value = container.get("message")
            if isinstance(value, str) and value:
                return value
        return None


def _decode_data_url(value: str) -> tuple[str, bytes]:
    if "," not in value:
        raise ProviderExecutionError("data URL is malformed")

    header, encoded = value.split(",", 1)
    mime_type = "application/octet-stream"
    if header.startswith("data:"):
        mime_type = header[5:].split(";", 1)[0] or mime_type

    if ";base64" in header:
        try:
            return mime_type, base64.b64decode(encoded, validate=True)
        except binascii.Error as exc:
            raise ProviderExecutionError("data URL base64 payload is invalid") from exc

    return mime_type, unquote_to_bytes(encoded)
