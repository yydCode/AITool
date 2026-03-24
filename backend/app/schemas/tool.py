"""工具相关 schema。"""

from typing import Any

from pydantic import BaseModel, Field, model_validator

# 前端本地上传图片时, 会把文件编码成 `data:` URL 再提交到后端。
# 对真实拍摄图或高分辨率截图, base64 字符串很容易超过 25 万字符,
# 如果这里限制过小, 请求会在进入业务逻辑前直接被 FastAPI 判成 422。
# 这里保留一个接近线上 `25m` 入口限制、但略低于网关上限的显式阈值,
# 既覆盖真实上传场景, 也避免 schema 对超大异常字符串完全不设防。
_TOOL_ASSET_URL_MAX_LENGTH = 24_000_000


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
    url: str = Field(min_length=1, max_length=_TOOL_ASSET_URL_MAX_LENGTH)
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
