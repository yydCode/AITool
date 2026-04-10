"""增长与漏斗指标 schema。"""

from pydantic import BaseModel


class FunnelMetricsResponse(BaseModel):
    visitors: int
    registered: int
    activated: int
    paid: int
    repurchased: int


class FunnelEventDictionaryItem(BaseModel):
    key: str
    stage: str
    description: str


class FunnelEventDictionaryResponse(BaseModel):
    items: list[FunnelEventDictionaryItem]
