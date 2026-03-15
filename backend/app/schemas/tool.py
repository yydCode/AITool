"""工具相关 schema。"""

from typing import Any

from pydantic import BaseModel, Field


class ToolSummary(BaseModel):
    slug: str
    name: str
    description: str
    category: str
    is_active: bool
    sort_order: int


class ToolDetail(BaseModel):
    slug: str
    name: str
    description: str
    category: str
    is_active: bool
    sort_order: int
    input_schema: dict[str, Any]
    default_model: str


class ToolExecuteInput(BaseModel):
    prompt: str = Field(min_length=1, max_length=10000)


class ToolExecuteRequest(BaseModel):
    input: ToolExecuteInput
    model: str | None = None
