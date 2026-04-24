"""Backoffice 统一后台 schema。"""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

BackofficeRole = Literal["admin"]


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
    operation: Literal["create", "draft_save", "publish", "rollback", "reorder", "bootstrap"]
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


class BackofficeSeoEntryDTO(BaseModel):
    """SEO 单语言条目。"""

    id: str
    entity_type: str
    entity_id: str
    locale: str
    meta_title: str
    meta_description: str
    canonical_url: str | None
    robots_index: bool
    robots_follow: bool
    og_title: str | None
    og_description: str | None
    og_image_asset_id: str | None
    twitter_card: str | None
    json_ld: dict[str, object] | None
    status: str
    updated_by: str | None
    published_by: str | None
    published_at: datetime | None
    created_at: datetime


class BackofficeSeoEntityListDTO(BaseModel):
    """SEO 列表。"""

    items: list[BackofficeSeoEntryDTO]
    total: int
    page: int
    page_size: int


class BackofficeSeoEntityListResponse(BackofficeEnvelope):
    data: BackofficeSeoEntityListDTO


class BackofficeSeoEntityDetailDTO(BaseModel):
    """SEO 实体详情(按 locale 聚合)."""

    entity_type: str
    entity_id: str
    entries: list[BackofficeSeoEntryDTO]


class BackofficeSeoEntityDetailResponse(BackofficeEnvelope):
    data: BackofficeSeoEntityDetailDTO


class BackofficeSeoSaveRequest(BaseModel):
    """SEO 草稿写入请求。"""

    locale: str = Field(min_length=2, max_length=16)
    meta_title: str = Field(min_length=1, max_length=255)
    meta_description: str = Field(min_length=1, max_length=2000)
    canonical_url: str | None = Field(default=None, max_length=2048)
    robots_index: bool = True
    robots_follow: bool = True
    og_title: str | None = Field(default=None, max_length=255)
    og_description: str | None = None
    og_image_asset_id: str | None = Field(default=None, max_length=36)
    twitter_card: str | None = Field(default=None, max_length=32)
    json_ld: dict[str, object] | None = None


class BackofficeSeoPublishRequest(BaseModel):
    """SEO 发布请求。"""

    locale: str | None = Field(default=None, min_length=2, max_length=16)


class BackofficeSeoVersionItemDTO(BaseModel):
    """SEO 历史版本。"""

    id: str
    locale: str
    version: int
    snapshot: dict[str, object]
    created_at: datetime
    created_by: str | None


class BackofficeSeoVersionListDTO(BaseModel):
    """SEO 版本列表。"""

    entity_type: str
    entity_id: str
    items: list[BackofficeSeoVersionItemDTO]


class BackofficeSeoVersionListResponse(BackofficeEnvelope):
    data: BackofficeSeoVersionListDTO


class BackofficeSeoRollbackRequest(BaseModel):
    """SEO 回滚请求。"""

    locale: str = Field(min_length=2, max_length=16)
    version: int = Field(ge=1)


class BackofficeSeoValidationIssueDTO(BaseModel):
    """SEO 校验问题。"""

    code: str
    level: Literal["error", "warning"]
    field: str
    message: str


class BackofficeSeoValidateRequest(BaseModel):
    """SEO 校验请求。"""

    meta_title: str = Field(min_length=1, max_length=255)
    meta_description: str = Field(min_length=1, max_length=2000)
    canonical_url: str | None = Field(default=None, max_length=2048)
    robots_index: bool = True
    robots_follow: bool = True


class BackofficeSeoValidateResultDTO(BaseModel):
    """SEO 校验结果。"""

    passed: bool
    issues: list[BackofficeSeoValidationIssueDTO]


class BackofficeSeoValidateResponse(BackofficeEnvelope):
    data: BackofficeSeoValidateResultDTO


class BackofficeSeoBootstrapRequest(BaseModel):
    """SEO 初始化导入请求。"""

    overwrite: bool = False


class BackofficeProductCatalogDTO(BaseModel):
    """产品目录条目。"""

    id: str
    tool_slug: str
    display_name: str
    summary: str
    status: str
    sort_order: int
    entry_strategy: str
    icon_asset_id: str | None
    default_locale: str
    updated_by: str | None
    published_at: datetime | None
    created_at: datetime


class BackofficeProductListDTO(BaseModel):
    """产品目录列表。"""

    items: list[BackofficeProductCatalogDTO]
    total: int
    page: int
    page_size: int


class BackofficeProductListResponse(BackofficeEnvelope):
    data: BackofficeProductListDTO


class BackofficeProductDetailResponse(BackofficeEnvelope):
    data: BackofficeProductCatalogDTO


class BackofficeProductPatchRequest(BaseModel):
    """产品目录局部更新。"""

    display_name: str | None = Field(default=None, min_length=1, max_length=120)
    summary: str | None = Field(default=None, min_length=1, max_length=2000)
    status: Literal["draft", "published", "hidden"] | None = None
    sort_order: int | None = None
    entry_strategy: Literal["workspace_only", "legacy_redirect"] | None = None
    icon_asset_id: str | None = Field(default=None, max_length=36)
    default_locale: str | None = Field(default=None, min_length=2, max_length=16)


class BackofficeProductReorderItem(BaseModel):
    """产品排序项。"""

    tool_slug: str = Field(min_length=1, max_length=80)
    sort_order: int


class BackofficeProductReorderRequest(BaseModel):
    """产品批量排序请求。"""

    items: list[BackofficeProductReorderItem]


class BackofficeRuntimeConfigDTO(BaseModel):
    """工具运行配置条目。"""

    id: str
    tool_slug: str
    primary_provider: str
    primary_model: str
    fallback_provider: str | None
    fallback_model: str | None
    timeout_seconds: int
    retry_policy: dict[str, object]
    cost_guardrail: dict[str, object]
    status: str
    updated_by: str | None
    published_by: str | None
    published_at: datetime | None
    created_at: datetime


class BackofficeRuntimeConfigListDTO(BaseModel):
    """运行配置列表。"""

    items: list[BackofficeRuntimeConfigDTO]
    total: int
    page: int
    page_size: int


class BackofficeRuntimeConfigListResponse(BackofficeEnvelope):
    data: BackofficeRuntimeConfigListDTO


class BackofficeRuntimeConfigDetailResponse(BackofficeEnvelope):
    data: BackofficeRuntimeConfigDTO


class BackofficeRuntimeConfigSaveRequest(BaseModel):
    """运行配置写入请求。"""

    primary_provider: str = Field(min_length=1, max_length=64)
    primary_model: str = Field(min_length=1, max_length=128)
    fallback_provider: str | None = Field(default=None, max_length=64)
    fallback_model: str | None = Field(default=None, max_length=128)
    timeout_seconds: int = Field(default=120, ge=1, le=600)
    retry_policy: dict[str, object] = Field(default_factory=dict)
    cost_guardrail: dict[str, object] = Field(default_factory=dict)


class BackofficeRuntimeConfigVersionItemDTO(BaseModel):
    """运行配置历史版本。"""

    id: str
    version: int
    snapshot: dict[str, object]
    created_at: datetime
    created_by: str | None


class BackofficeRuntimeConfigVersionListDTO(BaseModel):
    """运行配置版本列表。"""

    tool_slug: str
    items: list[BackofficeRuntimeConfigVersionItemDTO]


class BackofficeRuntimeConfigVersionListResponse(BackofficeEnvelope):
    data: BackofficeRuntimeConfigVersionListDTO


class BackofficeRuntimeConfigRollbackRequest(BaseModel):
    """运行配置回滚请求。"""

    version: int = Field(ge=1)
