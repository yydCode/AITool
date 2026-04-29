"""图片供应商相关模型。"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Literal

ProviderName = Literal["apimart", "bytedance", "fal", "openrouter"]
RoutingMode = Literal["primary", "fallback", "benchmark"]
AssetRole = Literal["input", "mask", "output"]


@dataclass(slots=True)
class ExecutionAsset:
    """统一的输入/输出资源描述。"""

    url: str
    role: AssetRole
    mime_type: str | None = None
    filename: str | None = None
    width: int | None = None
    height: int | None = None
    size_bytes: int | None = None


@dataclass(slots=True)
class ImageExecutionRequest:
    """图片工具执行请求。"""

    tool_slug: str
    prompt: str | None
    negative_prompt: str | None
    input_asset: ExecutionAsset
    mask_asset: ExecutionAsset | None = None
    tool_options: dict[str, Any] = field(default_factory=dict)


@dataclass(slots=True)
class PromptRewriteResult:
    """提示词辅助重写结果。"""

    prompt: str
    input_tokens: int = 0
    output_tokens: int = 0


@dataclass(slots=True)
class ImageExecutionResult:
    """图片供应商返回的统一结果。"""

    output_assets: list[ExecutionAsset]
    provider: ProviderName
    provider_model: str
    routing_mode: RoutingMode
    cost: float = 0.0
    input_tokens: int = 0
    output_tokens: int = 0
    image_count: int = 1
    resolution: str | None = None
    raw_response: dict[str, Any] | None = None


class ProviderError(RuntimeError):
    """供应商调用失败。"""


class ProviderNotConfiguredError(ProviderError):
    """供应商未配置。"""


class ProviderExecutionError(ProviderError):
    """供应商执行失败。"""
