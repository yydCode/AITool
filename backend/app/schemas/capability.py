"""能力组相关 schema。"""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel


class CapabilitySummary(BaseModel):
    slug: str
    name: str
    description: str
    category: str
    mode: str
    is_active: bool
    sort_order: int


class CapabilityDetail(CapabilitySummary):
    input_schema: dict[str, Any]
    ui_schema: dict[str, Any]
    default_model: str
