"""任务执行相关 schema。"""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field

from app.schemas.common import SSEAsset, SSEDoneEvent, SSEErrorEvent
from app.schemas.tool import ToolAssetInput


class JobExecuteInput(BaseModel):
    prompt: str | None = Field(default=None, min_length=1, max_length=10000)
    negative_prompt: str | None = Field(default=None, max_length=10000)
    input_asset: ToolAssetInput | None = None
    mask_asset: ToolAssetInput | None = None
    reference_assets: list[ToolAssetInput] = Field(default_factory=list)
    tool_options: dict[str, Any] = Field(default_factory=dict)


class JobCreateRequest(BaseModel):
    capability_slug: str
    input: JobExecuteInput
    model: str | None = None


class JobCreateResponse(BaseModel):
    id: str
    capability_slug: str
    status: str
    request_id: str


class JobDetailResponse(BaseModel):
    id: str
    capability_slug: str
    status: str
    provider: str
    provider_model: str
    request_id: str
    created_at: str
    completed_at: str | None = None
    latency_ms: int | None = None
    cost: float = 0.0
    error_code: str | None = None
    error_message: str | None = None
    output_assets: list[SSEAsset] = Field(default_factory=list)


class SSEJobStartEvent(BaseModel):
    job_id: str
    capability_slug: str
    request_id: str
    model: str
    started_at: str


class SSEJobProgressEvent(BaseModel):
    job_id: str
    capability_slug: str
    request_id: str
    status: str
    provider_task_id: str | None = None


class SSEJobDoneEvent(SSEDoneEvent):
    job_id: str
    capability_slug: str


class SSEJobErrorEvent(SSEErrorEvent):
    job_id: str
    capability_slug: str
