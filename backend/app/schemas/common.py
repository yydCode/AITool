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
    tool_slug: str
    model: str
    started_at: str


class SSEDeltaEvent(BaseModel):
    """SSE delta 事件。"""

    text: str
    chunk_index: int = Field(ge=0)


class SSEUsage(BaseModel):
    """用量信息。"""

    input_tokens: int = Field(ge=0)
    output_tokens: int = Field(ge=0)
    cost: float = Field(ge=0)


class SSEDoneEvent(BaseModel):
    """SSE done 事件。"""

    usage: SSEUsage
    latency_ms: int = Field(ge=0)
    status: Literal["success", "error"]


class SSEErrorEvent(BaseModel):
    """SSE error 事件。"""

    code: str
    message: str
    request_id: str
    status: Literal["error"] = "error"
