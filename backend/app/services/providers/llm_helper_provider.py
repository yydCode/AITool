"""OpenRouter/LiteLLM 辅助提示词服务。"""

from __future__ import annotations

import json
from typing import Any

from app.config import settings
from app.services.llm_service import LLMService
from app.services.providers.models import PromptRewriteResult


class LLMHelperProvider:
    """通过 LiteLLM 调用辅助模型做提示词整理。"""

    def __init__(self, llm_service: LLMService | None = None) -> None:
        self.llm_service = llm_service or LLMService()

    async def rewrite_prompt(
        self,
        *,
        tool_slug: str,
        prompt: str | None,
        tool_options: dict[str, Any],
    ) -> PromptRewriteResult:
        model = settings.IMAGE_PROMPT_HELPER_MODEL
        normalized_prompt = (prompt or "").strip()
        if not model or not normalized_prompt:
            return PromptRewriteResult(prompt=normalized_prompt)

        instruction = self._build_instruction(tool_slug=tool_slug, prompt=normalized_prompt, tool_options=tool_options)
        rewritten = await self.llm_service.chat_complete(model=model, prompt=instruction)
        cleaned = rewritten.strip() or normalized_prompt
        return PromptRewriteResult(
            prompt=cleaned,
            input_tokens=self._estimate_tokens(instruction),
            output_tokens=self._estimate_tokens(cleaned),
        )

    @staticmethod
    def _build_instruction(*, tool_slug: str, prompt: str, tool_options: dict[str, Any]) -> str:
        options_text = json.dumps(tool_options, ensure_ascii=True, sort_keys=True)
        return (
            "Rewrite the user request into one concise image-editing instruction. "
            "Preserve product details, brand-neutral visual intent, and output constraints. "
            "Return instruction text only.\n\n"
            f"tool_slug: {tool_slug}\n"
            f"tool_options: {options_text}\n"
            f"user_request: {prompt}"
        )

    @staticmethod
    def _estimate_tokens(text: str) -> int:
        return max(1, len(text) // 4)
