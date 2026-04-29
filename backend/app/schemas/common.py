"""通用响应模型。"""

from typing import Literal

from pydantic import BaseModel, Field


class ErrorResponse(BaseModel):
    """标准错误体。"""

    code: str
    message: str
    request_id: str | None = None


class SSEStartEvent(BaseModel):
    """SSE start 事件。"""

    request_id: str
    tool_slug: str | None = None
    capability_slug: str | None = None
    model: str
    started_at: str


class SSEDeltaEvent(BaseModel):
    """SSE delta 事件。"""

    text: str
    chunk_index: int = Field(ge=0)


class SSEAsset(BaseModel):
    """统一资源结果。"""

    url: str
    role: Literal["input", "mask", "output"]
    mime_type: str | None = None
    filename: str | None = None
    width: int | None = Field(default=None, ge=1)
    height: int | None = Field(default=None, ge=1)
    size_bytes: int | None = Field(default=None, ge=0)


class SSEProviderTrace(BaseModel):
    """供应商路由信息。"""

    provider: Literal["apimart", "bytedance", "fal", "openrouter"]
    provider_model: str
    routing_mode: Literal["primary", "fallback", "benchmark"]


class SSEUsage(BaseModel):
    """用量信息。"""

    input_tokens: int = Field(ge=0)
    output_tokens: int = Field(ge=0)
    image_count: int = Field(default=0, ge=0)
    resolution: str | None = None
    cost: float = Field(ge=0)


class SSEDoneEvent(BaseModel):
    """SSE done 事件。"""

    usage: SSEUsage
    latency_ms: int = Field(ge=0)
    status: Literal["success", "error"]
    output_assets: list[SSEAsset] = Field(default_factory=list)
    provider_trace: SSEProviderTrace | None = None


class SSEErrorEvent(BaseModel):
    """SSE error 事件。"""

    code: str
    message: str
    request_id: str
    status: Literal["error"] = "error"
