"""Backoffice 统一后台 schema。"""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

BackofficeRole = Literal["owner", "editor", "analyst"]


class BackofficeMeta(BaseModel):
    """统一响应元信息。"""

    request_id: str
    action_id: str
    operator: str
    timestamp: datetime
    audit_ref: str | None = None


class BackofficeEnvelope(BaseModel):
    """统一包裹结构。"""

    meta: BackofficeMeta


class BackofficeOverviewMetrics(BaseModel):
    """后台总览核心指标。"""

    registered: int
    activated: int
    paid: int
    repurchased: int


class BackofficeRecentAuditItem(BaseModel):
    """总览页最近操作列表。"""

    id: str
    action: str
    resource_type: str
    resource_id: str | None
    user_id: str | None
    created_at: datetime


class BackofficeOverviewDTO(BaseModel):
    """总览数据。"""

    role: BackofficeRole
    metrics: BackofficeOverviewMetrics
    recent_audits: list[BackofficeRecentAuditItem]


class BackofficeOverviewResponse(BackofficeEnvelope):
    data: BackofficeOverviewDTO


class BackofficeContentDocDTO(BaseModel):
    """内容中心文档摘要。"""

    id: str
    collection: str
    status: str | None
    title: str | None
    slug: str | None
    updated_at: datetime | None
    created_at: datetime | None


class BackofficeContentListDTO(BaseModel):
    """内容中心列表。"""

    collection: str
    items: list[BackofficeContentDocDTO]
    total: int
    page: int
    page_size: int


class BackofficeContentListResponse(BackofficeEnvelope):
    data: BackofficeContentListDTO


class BackofficeContentDetailDTO(BaseModel):
    """内容中心文档详情。"""

    id: str
    collection: str
    data: dict[str, object]


class BackofficeContentDetailResponse(BackofficeEnvelope):
    data: BackofficeContentDetailDTO


class BackofficeContentMutationRequest(BaseModel):
    """内容中心写入请求。"""

    data: dict[str, object]


class BackofficePublishResultDTO(BaseModel):
    """发布/回滚结果。"""

    id: str
    collection: str
    operation: Literal["create", "draft_save", "publish", "rollback"]
    status: str


class BackofficePublishResultResponse(BackofficeEnvelope):
    data: BackofficePublishResultDTO


class BackofficeOpsConfigDTO(BaseModel):
    """运营配置视图。"""

    id: str | None
    collection: str
    data: dict[str, object]


class BackofficeOpsConfigResponse(BackofficeEnvelope):
    data: BackofficeOpsConfigDTO


class BackofficeOpsConfigMutationRequest(BaseModel):
    """运营配置更新请求。"""

    data: dict[str, object]
    publish: bool = False


class BackofficeBillingAnalyticsDTO(BaseModel):
    """经营数据视图。"""

    metrics: BackofficeOverviewMetrics
    subscription: dict[str, object]
    recent_credit_ledger: list[dict[str, object]]
    recent_usage: list[dict[str, object]]


class BackofficeBillingAnalyticsResponse(BackofficeEnvelope):
    data: BackofficeBillingAnalyticsDTO


class BackofficeComplianceRequest(BaseModel):
    """合规工单请求。"""

    action: Literal["data_export", "data_delete", "key_rotate"]


class BackofficeComplianceTicketDTO(BaseModel):
    """合规工单响应。"""

    ticket_id: str
    status: str
    message: str


class BackofficeComplianceResponse(BackofficeEnvelope):
    data: BackofficeComplianceTicketDTO


class BackofficeAuditLogDTO(BaseModel):
    """审计日志条目。"""

    id: str
    user_id: str | None
    action: str
    resource_type: str
    resource_id: str | None
    detail: dict[str, object]
    created_at: datetime


class BackofficeAuditListDTO(BaseModel):
    """审计日志列表。"""

    items: list[BackofficeAuditLogDTO]
    total: int
    page: int
    page_size: int


class BackofficeAuditListResponse(BackofficeEnvelope):
    data: BackofficeAuditListDTO


class BackofficeRoleAssignmentDTO(BaseModel):
    """后台用户角色分配。"""

    id: str
    email: str
    name: str
    role: BackofficeRole
    raw_cms_role: str
    backoffice_enabled: bool
    last_backoffice_login_at: datetime | None


class BackofficeAccessListDTO(BaseModel):
    """后台用户权限列表。"""

    items: list[BackofficeRoleAssignmentDTO]
    total: int
    page: int
    page_size: int


class BackofficeAccessListResponse(BackofficeEnvelope):
    data: BackofficeAccessListDTO


class BackofficeRoleAssignmentUpdateRequest(BaseModel):
    """后台用户权限更新请求。"""

    role: BackofficeRole
    backoffice_enabled: bool = True


class BackofficeRoleAssignmentResponse(BackofficeEnvelope):
    data: BackofficeRoleAssignmentDTO


class BackofficeVersionItemDTO(BaseModel):
    """内容版本条目。"""

    id: str
    updated_at: datetime | None
    status: str | None
    version_data: dict[str, object] = Field(default_factory=dict)


class BackofficeVersionListDTO(BaseModel):
    """内容版本列表。"""

    collection: str
    doc_id: str
    items: list[BackofficeVersionItemDTO]


class BackofficeVersionListResponse(BackofficeEnvelope):
    data: BackofficeVersionListDTO
