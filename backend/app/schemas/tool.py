"""工具相关 schema。"""

from typing import Any

from pydantic import BaseModel, Field, model_validator


class ToolSummary(BaseModel):
    slug: str
    name: str
    description: str
    category: str
    mode: str
    is_active: bool
    sort_order: int


class ToolDetail(BaseModel):
    slug: str
    name: str
    description: str
    category: str
    mode: str
    is_active: bool
    sort_order: int
    input_schema: dict[str, Any]
    default_model: str


class ToolAssetInput(BaseModel):
    url: str = Field(min_length=1, max_length=250000)
    mime_type: str | None = Field(default=None, max_length=120)
    filename: str | None = Field(default=None, max_length=255)
    width: int | None = Field(default=None, ge=1)
    height: int | None = Field(default=None, ge=1)
    size_bytes: int | None = Field(default=None, ge=0)


class ToolExecuteInput(BaseModel):
    prompt: str | None = Field(default=None, min_length=1, max_length=10000)
    negative_prompt: str | None = Field(default=None, max_length=10000)
    input_asset: ToolAssetInput | None = None
    mask_asset: ToolAssetInput | None = None
    tool_options: dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def ensure_actionable(self) -> "ToolExecuteInput":
        if self.prompt is None and self.input_asset is None:
            raise ValueError("either prompt or input_asset is required")
        return self


class ToolExecuteRequest(BaseModel):
    input: ToolExecuteInput
    model: str | None = None
