"""LiteLLM/Responses API 调用封装。"""

from __future__ import annotations

from collections.abc import AsyncGenerator
from typing import Any

import httpx
from openai import APIError, AsyncOpenAI

from app.config import settings

DEFAULT_DEVELOPER_PROMPT = "You are a concise assistant for an AI tool website."


class ModelUnavailableError(Exception):
    """模型不可用。"""


class LLMService:
    """统一的 LLM 调用层, 默认通过 LiteLLM Proxy 路由。"""

    def __init__(self) -> None:
        self.client = AsyncOpenAI(base_url=settings.LITELLM_BASE_URL, api_key=settings.LITELLM_API_KEY)

    async def chat_complete(self, *, model: str, prompt: str) -> str:
        """非流式调用大模型并返回纯文本。"""
        if settings.RESPONSES_API_URL:
            output_chunks: list[str] = []
            async for chunk in self._chat_via_responses_api(model=model, prompt=prompt):
                output_chunks.append(chunk)
            text = "".join(output_chunks).strip()
            if text:
                return text
            raise RuntimeError("responses api returned empty output text")

        try:
            response = await self.client.chat.completions.create(
                model=model,
                messages=[
                    {
                        "role": "system",
                        "content": DEFAULT_DEVELOPER_PROMPT,
                    },
                    {"role": "user", "content": prompt},
                ],
                stream=False,
            )
        except APIError as exc:
            message = str(exc)
            if self._is_model_unavailable_message(message):
                raise ModelUnavailableError(message) from exc
            raise

        if not response.choices:
            raise RuntimeError("model returned no choices")

        response_message = response.choices[0].message
        content = response_message.content if response_message else None
        if isinstance(content, str) and content.strip():
            return content
        raise RuntimeError("model returned empty content")

    async def chat_stream(self, *, model: str, prompt: str) -> AsyncGenerator[str, None]:
        """流式调用大模型并产出纯文本增量。"""
        if settings.RESPONSES_API_URL:
            async for text in self._chat_via_responses_api(model=model, prompt=prompt):
                yield text
            return

        try:
            response = await self.client.chat.completions.create(
                model=model,
                messages=[
                    {
                        "role": "system",
                        "content": DEFAULT_DEVELOPER_PROMPT,
                    },
                    {"role": "user", "content": prompt},
                ],
                stream=True,
            )
        except APIError as exc:
            message = str(exc)
            if self._is_model_unavailable_message(message):
                raise ModelUnavailableError(message) from exc
            raise

        async for chunk in response:
            if not chunk.choices:
                continue
            delta = chunk.choices[0].delta
            delta_text = delta.content if delta else None
            if isinstance(delta_text, str) and delta_text:
                yield delta_text

    async def _chat_via_responses_api(self, *, model: str, prompt: str) -> AsyncGenerator[str, None]:
        api_url = settings.RESPONSES_API_URL
        api_key = settings.RESPONSES_API_KEY
        if not api_url:
            raise RuntimeError("RESPONSES_API_URL is not configured")
        if not api_key:
            raise RuntimeError("RESPONSES_API_KEY is required when RESPONSES_API_URL is configured")

        payload: dict[str, Any] = {
            "model": model,
            "input": [
                {
                    "type": "message",
                    "role": "developer",
                    "content": [{"type": "input_text", "text": DEFAULT_DEVELOPER_PROMPT}],
                },
                {
                    "type": "message",
                    "role": "user",
                    "content": [{"type": "input_text", "text": prompt}],
                },
            ],
        }

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
                response = await client.post(
                    api_url,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {api_key}",
                    },
                    json=payload,
                )
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            message = self._extract_error_message(exc.response)
            if self._is_model_unavailable_message(message):
                raise ModelUnavailableError(message) from exc
            raise RuntimeError(f"responses api request failed: {message}") from exc
        except httpx.HTTPError as exc:
            raise RuntimeError(f"responses api request failed: {exc}") from exc

        text = self._extract_output_text(self._safe_json(response))
        if not text:
            raise RuntimeError("responses api returned empty output text")
        yield text

    @staticmethod
    def _safe_json(response: httpx.Response) -> dict[str, Any]:
        try:
            payload = response.json()
        except ValueError:
            return {}
        if isinstance(payload, dict):
            return payload
        return {}

    @classmethod
    def _extract_error_message(cls, response: httpx.Response) -> str:
        payload = cls._safe_json(response)
        error_data = payload.get("error")
        if isinstance(error_data, dict):
            message = error_data.get("message")
            if isinstance(message, str) and message:
                return message
        fallback = response.text.strip()
        return fallback if fallback else f"HTTP {response.status_code}"

    @staticmethod
    def _extract_output_text(payload: dict[str, Any]) -> str:
        output_text = payload.get("output_text")
        if isinstance(output_text, str) and output_text:
            return output_text

        chunks: list[str] = []
        output = payload.get("output")
        if not isinstance(output, list):
            return ""

        for item in output:
            if not isinstance(item, dict):
                continue
            content = item.get("content")
            if not isinstance(content, list):
                continue
            for block in content:
                if not isinstance(block, dict):
                    continue
                text = block.get("text")
                if isinstance(text, str) and text:
                    chunks.append(text)

        return "".join(chunks)

    @staticmethod
    def _is_model_unavailable_message(message: str) -> bool:
        lowered = message.lower()
        return "model" in lowered and (
            "not found" in lowered or "unavailable" in lowered or "does not exist" in lowered
        )
