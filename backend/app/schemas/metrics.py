"""指标仓(一期)查询 schema。"""

from __future__ import annotations

from pydantic import BaseModel, Field


class MetricsFunnelDTO(BaseModel):
    """漏斗核心指标。"""

    visitors: int
    registered: int
    activated: int
    paid: int
    repurchased: int


class MetricsRetentionDTO(BaseModel):
    """留存指标(一期按成功执行行为计算)。"""

    base_users: int
    day_1: float
    day_7: float
    day_30: float


class MetricsCostDTO(BaseModel):
    """成本与稳定性指标。"""

    total_cost: float
    average_cost_per_success: float
    success_rate: float
    total_requests: int
    success_requests: int


class MetricsDictionaryItemDTO(BaseModel):
    """指标字典条目。"""

    key: str
    stage: str
    description: str


class MetricsDictionaryResponse(BaseModel):
    """指标字典响应。"""

    items: list[MetricsDictionaryItemDTO]


class MetricsDashboardDTO(BaseModel):
    """后台经营看板聚合视图。"""

    funnel: MetricsFunnelDTO
    retention: MetricsRetentionDTO
    cost: MetricsCostDTO
    dictionary: list[MetricsDictionaryItemDTO] = Field(default_factory=list)
    subscription: dict[str, int]
    recent_credit_ledger: list[dict[str, object]]
    recent_usage: list[dict[str, object]]
