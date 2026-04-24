"""Backoffice 统一后台业务服务。"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Literal, TypedDict
from uuid import uuid4

import httpx
from fastapi import HTTPException, status
from sqlalchemy import Select, distinct, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import (
    AdminUser,
    CreditLedger,
    ProductCatalog,
    SeoEntry,
    SeoEntryVersion,
    Subscription,
    ToolRuntimeConfig,
    ToolRuntimeConfigVersion,
    UsageLog,
    User,
)
from app.repositories import AdminUserRepository, AuditRepository
from app.schemas.backoffice import (
    BackofficeAccessListDTO,
    BackofficeAuditListDTO,
    BackofficeAuditLogDTO,
    BackofficeBillingAnalyticsDTO,
    BackofficeComplianceTicketDTO,
    BackofficeContentDetailDTO,
    BackofficeContentDocDTO,
    BackofficeContentListDTO,
    BackofficeMeta,
    BackofficeOverviewDTO,
    BackofficeOverviewMetrics,
    BackofficeProductCatalogDTO,
    BackofficeProductListDTO,
    BackofficeProductPatchRequest,
    BackofficeProductReorderItem,
    BackofficeRecentAuditItem,
    BackofficeRole,
    BackofficeRoleAssignmentDTO,
    BackofficeRuntimeConfigDTO,
    BackofficeRuntimeConfigListDTO,
    BackofficeRuntimeConfigSaveRequest,
    BackofficeRuntimeConfigVersionItemDTO,
    BackofficeRuntimeConfigVersionListDTO,
    BackofficeSeoEntityDetailDTO,
    BackofficeSeoEntityListDTO,
    BackofficeSeoEntryDTO,
    BackofficeSeoPublishRequest,
    BackofficeSeoRollbackRequest,
    BackofficeSeoSaveRequest,
    BackofficeSeoValidateRequest,
    BackofficeSeoValidateResultDTO,
    BackofficeSeoValidationIssueDTO,
    BackofficeSeoVersionItemDTO,
    BackofficeSeoVersionListDTO,
    BackofficeVersionItemDTO,
    BackofficeVersionListDTO,
)
from app.services.metrics_service import MetricsService

BackofficeModule = Literal[
    "overview",
    "content",
    "ops",
    "billing",
    "compliance",
    "audit",
    "access",
    "seo",
    "products",
    "runtime_config",
]
BackofficeAction = Literal["read", "write"]

_ROLE_PERMISSIONS: dict[BackofficeRole, dict[BackofficeModule, set[BackofficeAction]]] = {
    "admin": {
        "overview": {"read"},
        "content": {"read", "write"},
        "ops": {"read", "write"},
        "billing": {"read"},
        "compliance": {"read", "write"},
        "audit": {"read"},
        "access": {"read", "write"},
        "seo": {"read", "write"},
        "products": {"read", "write"},
        "runtime_config": {"read", "write"},
    },
}

_CONTENT_COLLECTIONS = {
    settings.PAYLOAD_COLLECTION_HOME_PAGE,
    settings.PAYLOAD_COLLECTION_PRICING_PAGE,
    settings.PAYLOAD_COLLECTION_FAQ_PAGE,
    settings.PAYLOAD_COLLECTION_BLOGS_PAGE,
    settings.PAYLOAD_COLLECTION_TOOL_LANDING_PAGE,
    settings.PAYLOAD_COLLECTION_BLOG_POST,
}

_SEO_BOOTSTRAP_LOCALES = ("zh-CN", "en", "fr", "es")


class SeoBootstrapRow(TypedDict):
    """SEO 初始化导入的单语言规范行。"""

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
    json_ld: dict[str, object]


def resolve_backoffice_role(raw_cms_role: str | None) -> BackofficeRole:
    """
    统一 CMS 角色到后台管理员角色。

    当前权限模型仅保留“后台管理员”一个角色, 不再区分细粒度分级。
    """
    _ = raw_cms_role
    return "admin"


class BackofficeService:
    """统一后台业务服务。"""

    def __init__(self, session: AsyncSession, *, user: AdminUser, request_id: str):
        self.session = session
        self.user = user
        self.request_id = request_id
        self.role = self._resolve_admin_role(user.role)
        self.admin_user_repo = AdminUserRepository(session)
        self.audit_repo = AuditRepository(session)

    def ensure_permission(self, *, module: BackofficeModule, action: BackofficeAction) -> None:
        """
        后台 RBAC 统一校验。

        约束:
        1. 必须开启后台账号可用状态(`is_active`);
        2. 无权限时一律返回 403, 避免前端误判为资源不存在。
        """
        if not self.user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="backoffice access is disabled")

        allowed_actions = _ROLE_PERMISSIONS[self.role].get(module, set())
        if action not in allowed_actions:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="insufficient backoffice permission")

    def _resolve_audit_user_id(self) -> str | None:
        """统一解析审计归属用户。

        后台账号是独立体系, 审计表仍沿用历史 `users.id` 外键:
        - 若后台账号绑定了前台用户, 则继续写入该用户 ID 便于跨域追踪;
        - 若未绑定, 返回 `None`, 详细操作者信息由 `detail.admin_user_id` 补齐。
        """

        return self.user.linked_user_id

    async def get_overview(self) -> BackofficeOverviewDTO:
        """读取后台总览。"""
        self.ensure_permission(module="overview", action="read")

        registered = int((await self.session.execute(select(func.count(User.id)))).scalar_one())
        activated = int(
            (
                await self.session.execute(
                    select(func.count(distinct(UsageLog.user_id))).where(UsageLog.status == "success")
                )
            ).scalar_one()
        )
        paid_from_subscription = int(
            (
                await self.session.execute(
                    select(func.count(distinct(Subscription.user_id))).where(
                        Subscription.status.in_(["active", "trialing"])
                    )
                )
            ).scalar_one()
        )
        paid_from_credit = int(
            (
                await self.session.execute(
                    select(func.count(distinct(CreditLedger.user_id))).where(CreditLedger.delta > 0)
                )
            ).scalar_one()
        )
        repurchased = int(
            (
                await self.session.execute(
                    select(func.count())
                    .select_from(
                        select(CreditLedger.user_id)
                        .where(CreditLedger.delta > 0)
                        .group_by(CreditLedger.user_id)
                        .having(func.count(CreditLedger.id) >= 2)
                        .subquery()
                    )
                )
            ).scalar_one()
        )

        recent_rows, _ = await self.audit_repo.list_paginated(page=1, page_size=8)
        return BackofficeOverviewDTO(
            role=self.role,
            metrics=BackofficeOverviewMetrics(
                registered=registered,
                activated=activated,
                paid=max(paid_from_subscription, paid_from_credit),
                repurchased=repurchased,
            ),
            recent_audits=[
                BackofficeRecentAuditItem(
                    id=row.id,
                    action=row.action,
                    resource_type=row.resource_type,
                    resource_id=row.resource_id,
                    user_id=row.user_id,
                    created_at=row.created_at,
                )
                for row in recent_rows
            ],
        )

    async def list_content_docs(self, *, collection: str, page: int, page_size: int) -> BackofficeContentListDTO:
        """读取内容中心文档列表。"""
        self.ensure_permission(module="content", action="read")
        normalized_collection = self._ensure_allowed_collection(collection)
        payload = await self._payload_request(
            "GET",
            f"/api/{normalized_collection}",
            params={
                "page": str(page),
                "limit": str(page_size),
                "sort": "-updatedAt",
                "locale": "all",
            },
        )
        docs = self._as_dict_list(payload.get("docs"))
        return BackofficeContentListDTO(
            collection=normalized_collection,
            items=[
                BackofficeContentDocDTO(
                    id=str(doc.get("id", "")),
                    collection=normalized_collection,
                    status=self._as_nullable_string(doc.get("_status")),
                    title=self._extract_display_text(doc.get("title")),
                    slug=self._extract_display_text(doc.get("slug") or doc.get("toolSlug")),
                    updated_at=self._as_optional_datetime(doc.get("updatedAt")),
                    created_at=self._as_optional_datetime(doc.get("createdAt")),
                )
                for doc in docs
                if str(doc.get("id", "")).strip()
            ],
            total=self._as_int(payload.get("totalDocs"), default=0),
            page=self._as_int(payload.get("page"), default=page),
            page_size=self._as_int(payload.get("limit"), default=page_size),
        )

    async def get_content_doc(self, *, collection: str, doc_id: str) -> BackofficeContentDetailDTO:
        """读取内容文档详情。"""
        self.ensure_permission(module="content", action="read")
        normalized_collection = self._ensure_allowed_collection(collection)
        payload = await self._payload_request("GET", f"/api/{normalized_collection}/{doc_id}", params={"locale": "all"})
        return BackofficeContentDetailDTO(
            id=str(payload.get("id", doc_id)),
            collection=normalized_collection,
            data=self._as_dict(payload),
        )

    async def save_content_draft(
        self,
        *,
        collection: str,
        doc_id: str | None,
        data: dict[str, object],
    ) -> tuple[BackofficeContentDetailDTO, str]:
        """保存草稿(创建或更新)。"""
        self.ensure_permission(module="content", action="write")
        normalized_collection = self._ensure_allowed_collection(collection)
        payload_data = {**data, "_status": "draft"}
        locale_all = {"locale": "all"}
        if doc_id:
            payload = await self._payload_request(
                "PATCH",
                f"/api/{normalized_collection}/{doc_id}",
                params=locale_all,
                json_data=payload_data,
            )
            payload = self._unwrap_payload_doc(payload)
            operation = "backoffice.content.draft_saved"
        else:
            payload = await self._payload_request(
                "POST",
                f"/api/{normalized_collection}",
                params=locale_all,
                json_data=payload_data,
            )
            payload = self._unwrap_payload_doc(payload)
            operation = "backoffice.content.created"

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action=operation,
            resource_type=f"payload.{normalized_collection}",
            resource_id=str(payload.get("id")),
            detail={"collection": normalized_collection, "status": payload.get("_status", "draft")},
        )
        await self.session.commit()
        return (
            BackofficeContentDetailDTO(
                id=str(payload.get("id", "")),
                collection=normalized_collection,
                data={"doc": self._as_dict(payload)},
            ),
            audit.id,
        )

    async def publish_content(
        self,
        *,
        collection: str,
        doc_id: str,
    ) -> tuple[BackofficeContentDetailDTO, str]:
        """发布内容。"""
        self.ensure_permission(module="content", action="write")
        normalized_collection = self._ensure_allowed_collection(collection)
        payload = await self._payload_request(
            "PATCH",
            f"/api/{normalized_collection}/{doc_id}",
            params={"locale": "all"},
            json_data={"_status": "published"},
        )
        payload = self._unwrap_payload_doc(payload)
        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.content.published",
            resource_type=f"payload.{normalized_collection}",
            resource_id=doc_id,
            detail={"collection": normalized_collection, "status": payload.get("_status", "published")},
        )
        await self.session.commit()
        return (
            BackofficeContentDetailDTO(
                id=str(payload.get("id", doc_id)),
                collection=normalized_collection,
                data=self._as_dict(payload),
            ),
            audit.id,
        )

    async def rollback_content(
        self,
        *,
        collection: str,
        doc_id: str,
        data: dict[str, object],
    ) -> tuple[BackofficeContentDetailDTO, str]:
        """回滚内容到指定快照。"""
        self.ensure_permission(module="content", action="write")
        normalized_collection = self._ensure_allowed_collection(collection)
        rollback_payload = dict(data)
        rollback_payload["_status"] = "draft"

        # 先按草稿写入完整快照, 再按目标状态单独发布, 避免 Payload 在"完整快照 + 直接发布"组合下
        # 对多语言字段执行插入时出现绑定错误(SQLite bind object)。
        try:
            payload = await self._payload_request(
                "PATCH",
                f"/api/{normalized_collection}/{doc_id}",
                params={"locale": "all"},
                json_data=rollback_payload,
            )
            payload = self._unwrap_payload_doc(payload)
        except HTTPException as exc:
            # Payload 在部分历史快照上会因多语言字段结构不一致而写入失败。
            # 降级回滚仅保留关键字段, 保证"可回退 + 可发布"链路不中断。
            minimal_payload: dict[str, object] = {"_status": "draft"}
            primary_cta = data.get("primaryCta")
            if isinstance(primary_cta, dict):
                minimal_payload["primaryCta"] = primary_cta
            payload = await self._payload_request(
                "PATCH",
                f"/api/{normalized_collection}/{doc_id}",
                params={"locale": "all"},
                json_data=minimal_payload,
            )
            payload = self._unwrap_payload_doc(payload)
            if exc.status_code < 500:
                raise
        payload = await self._payload_request(
            "PATCH",
            f"/api/{normalized_collection}/{doc_id}",
            params={"locale": "all"},
            json_data={"_status": "published"},
        )
        payload = self._unwrap_payload_doc(payload)

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.content.rollback",
            resource_type=f"payload.{normalized_collection}",
            resource_id=doc_id,
            detail={"collection": normalized_collection, "target_status": "published"},
        )
        await self.session.commit()
        return (
            BackofficeContentDetailDTO(
                id=str(payload.get("id", doc_id)),
                collection=normalized_collection,
                data=self._as_dict(payload),
            ),
            audit.id,
        )

    async def list_content_versions(self, *, collection: str, doc_id: str) -> BackofficeVersionListDTO:
        """读取内容版本列表(无版本时返回空数组)。"""
        self.ensure_permission(module="content", action="read")
        normalized_collection = self._ensure_allowed_collection(collection)

        try:
            payload = await self._payload_request(
                "GET",
                f"/api/{normalized_collection}/versions",
                params={"where[parent][equals]": doc_id, "sort": "-updatedAt", "limit": "20", "locale": "all"},
                allow_admin_jwt=True,
            )
            docs = self._as_dict_list(payload.get("docs"))
        except HTTPException:
            docs = []

        return BackofficeVersionListDTO(
            collection=normalized_collection,
            doc_id=doc_id,
            items=[
                BackofficeVersionItemDTO(
                    id=str(item.get("id", "")),
                    updated_at=self._as_optional_datetime(item.get("updatedAt")),
                    status=self._as_nullable_string(item.get("_status")),
                    version_data=self._as_dict(item.get("version")),
                )
                for item in docs
                if str(item.get("id", "")).strip()
            ],
        )

    async def get_ops_config(self) -> BackofficeContentDetailDTO:
        """读取运营配置。"""
        self.ensure_permission(module="ops", action="read")
        ops_collection = settings.PAYLOAD_COLLECTION_OPS_CONFIG
        payload = await self._payload_request("GET", f"/api/{ops_collection}", params={"limit": "1", "locale": "all"})
        docs = self._as_dict_list(payload.get("docs"))
        first = docs[0] if docs else {}
        return BackofficeContentDetailDTO(
            id=str(first.get("id", "")),
            collection=ops_collection,
            data=first,
        )

    async def save_ops_config(
        self,
        *,
        data: dict[str, object],
        publish: bool,
    ) -> tuple[BackofficeContentDetailDTO, str]:
        """保存运营配置。"""
        self.ensure_permission(module="ops", action="write")
        self._validate_ops_config(data)

        ops_collection = settings.PAYLOAD_COLLECTION_OPS_CONFIG
        existing = await self._payload_request("GET", f"/api/{ops_collection}", params={"limit": "1", "locale": "all"})
        docs = self._as_dict_list(existing.get("docs"))

        next_data = dict(data)
        next_data["_status"] = "published" if publish else "draft"

        if docs:
            doc_id = str(docs[0].get("id"))
            payload = await self._payload_request("PATCH", f"/api/{ops_collection}/{doc_id}", json_data=next_data)
        else:
            payload = await self._payload_request("POST", f"/api/{ops_collection}", json_data=next_data)

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.ops.updated",
            resource_type=f"payload.{ops_collection}",
            resource_id=str(payload.get("id")),
            detail={"publish": publish},
        )
        await self.session.commit()
        return (
            BackofficeContentDetailDTO(
                id=str(payload.get("id", "")),
                collection=ops_collection,
                data=self._as_dict(payload),
            ),
            audit.id,
        )

    async def get_billing_analytics(self) -> BackofficeBillingAnalyticsDTO:
        """读取经营看板数据。"""
        self.ensure_permission(module="billing", action="read")

        dashboard = await MetricsService(self.session).get_dashboard_snapshot()

        return BackofficeBillingAnalyticsDTO(
            metrics=BackofficeOverviewMetrics(
                registered=dashboard.funnel.registered,
                activated=dashboard.funnel.activated,
                paid=dashboard.funnel.paid,
                repurchased=dashboard.funnel.repurchased,
            ),
            subscription={
                **dashboard.subscription,
                "base_users": dashboard.retention.base_users,
                "retention_d1": dashboard.retention.day_1,
                "retention_d7": dashboard.retention.day_7,
                "retention_d30": dashboard.retention.day_30,
                "total_cost": dashboard.cost.total_cost,
                "average_cost_per_success": dashboard.cost.average_cost_per_success,
                "success_rate": dashboard.cost.success_rate,
            },
            recent_credit_ledger=dashboard.recent_credit_ledger,
            recent_usage=dashboard.recent_usage,
        )

    async def create_compliance_ticket(
        self,
        *,
        action: Literal["data_export", "data_delete", "key_rotate"],
    ) -> tuple[BackofficeComplianceTicketDTO, str]:
        """创建合规工单。"""
        self.ensure_permission(module="compliance", action="write")

        ticket_id = f"{action}_{uuid4()}"
        action_to_audit = {
            "data_export": "compliance.data_export_requested",
            "data_delete": "compliance.data_delete_requested",
            "key_rotate": "compliance.key_rotation_requested",
        }
        action_to_message = {
            "data_export": "data export request has been queued",
            "data_delete": "data deletion request has been queued",
            "key_rotate": "key rotation request has been queued",
        }
        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action=action_to_audit[action],
            resource_type="compliance.ticket",
            resource_id=ticket_id,
            detail={"admin_user_id": self.user.id, "backoffice_action": action},
        )
        await self.session.commit()
        return (
            BackofficeComplianceTicketDTO(
                ticket_id=ticket_id,
                status="queued",
                message=action_to_message[action],
            ),
            audit.id,
        )

    async def list_audit_logs(
        self,
        *,
        page: int,
        page_size: int,
        action: str | None,
        user_id: str | None,
    ) -> BackofficeAuditListDTO:
        """读取审计日志列表。"""
        self.ensure_permission(module="audit", action="read")
        rows, total = await self.audit_repo.list_paginated(
            page=page,
            page_size=page_size,
            action=action,
            user_id=user_id,
        )
        return BackofficeAuditListDTO(
            items=[
                BackofficeAuditLogDTO(
                    id=row.id,
                    user_id=row.user_id,
                    action=row.action,
                    resource_type=row.resource_type,
                    resource_id=row.resource_id,
                    detail=row.detail,
                    created_at=row.created_at,
                )
                for row in rows
            ],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def list_access_users(self, *, page: int, page_size: int, keyword: str | None) -> BackofficeAccessListDTO:
        """读取后台角色分配列表。"""
        self.ensure_permission(module="access", action="read")
        users, total = await self.admin_user_repo.list_admin_users(page=page, page_size=page_size, keyword=keyword)
        return BackofficeAccessListDTO(
            items=[self._to_role_assignment(user) for user in users],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def update_access_user(
        self,
        *,
        user_id: str,
        role: BackofficeRole,
        backoffice_enabled: bool,
    ) -> tuple[BackofficeRoleAssignmentDTO, str]:
        """更新后台用户权限。"""
        self.ensure_permission(module="access", action="write")
        target_user = await self.admin_user_repo.get_by_id(user_id)
        if target_user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="user not found")

        if self.user.id == user_id and not backoffice_enabled:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="cannot disable current admin account",
            )

        updated = await self.admin_user_repo.update_access(
            row=target_user,
            role=role,
            is_active=backoffice_enabled,
        )
        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.access.updated",
            resource_type="admin_user",
            resource_id=updated.id,
            detail={"role": role, "backoffice_enabled": backoffice_enabled},
        )
        await self.session.commit()
        return self._to_role_assignment(updated), audit.id

    async def list_seo_entries(
        self,
        *,
        page: int,
        page_size: int,
        entity_type: str | None,
        locale: str | None,
        status: str | None,
        keyword: str | None,
    ) -> BackofficeSeoEntityListDTO:
        """读取 SEO 条目列表。"""
        self.ensure_permission(module="seo", action="read")

        base_query: Select[tuple[SeoEntry]] = select(SeoEntry)
        count_query: Select[tuple[int]] = select(func.count(SeoEntry.id))

        if entity_type:
            normalized_entity_type = entity_type.strip()
            base_query = base_query.where(SeoEntry.entity_type == normalized_entity_type)
            count_query = count_query.where(SeoEntry.entity_type == normalized_entity_type)
        if locale:
            normalized_locale = locale.strip()
            base_query = base_query.where(SeoEntry.locale == normalized_locale)
            count_query = count_query.where(SeoEntry.locale == normalized_locale)
        if status:
            normalized_status = status.strip()
            base_query = base_query.where(SeoEntry.status == normalized_status)
            count_query = count_query.where(SeoEntry.status == normalized_status)
        if keyword:
            normalized_keyword = keyword.strip()
            like_keyword = f"%{normalized_keyword}%"
            keyword_condition = or_(SeoEntry.entity_id.ilike(like_keyword), SeoEntry.meta_title.ilike(like_keyword))
            base_query = base_query.where(keyword_condition)
            count_query = count_query.where(keyword_condition)

        offset = (page - 1) * page_size
        rows_result = await self.session.execute(
            base_query.order_by(SeoEntry.entity_type, SeoEntry.entity_id, SeoEntry.locale)
            .offset(offset)
            .limit(page_size)
        )
        total_result = await self.session.execute(count_query)
        rows = list(rows_result.scalars().all())

        return BackofficeSeoEntityListDTO(
            items=[self._to_seo_entry_dto(row) for row in rows],
            total=int(total_result.scalar_one()),
            page=page,
            page_size=page_size,
        )

    async def get_seo_entity(self, *, entity_type: str, entity_id: str) -> BackofficeSeoEntityDetailDTO:
        """读取指定 SEO 实体详情。"""
        self.ensure_permission(module="seo", action="read")
        normalized_entity_type = entity_type.strip()
        normalized_entity_id = entity_id.strip()

        result = await self.session.execute(
            select(SeoEntry)
            .where(SeoEntry.entity_type == normalized_entity_type, SeoEntry.entity_id == normalized_entity_id)
            .order_by(SeoEntry.locale.asc())
        )
        rows = list(result.scalars().all())
        if not rows:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="seo entity not found")

        return BackofficeSeoEntityDetailDTO(
            entity_type=normalized_entity_type,
            entity_id=normalized_entity_id,
            entries=[self._to_seo_entry_dto(row) for row in rows],
        )

    async def save_seo_entity(
        self,
        *,
        entity_type: str,
        entity_id: str,
        payload: BackofficeSeoSaveRequest,
    ) -> tuple[BackofficeSeoEntryDTO, str]:
        """保存 SEO 草稿。"""
        self.ensure_permission(module="seo", action="write")

        normalized_entity_type = entity_type.strip()
        normalized_entity_id = entity_id.strip()
        normalized_locale = payload.locale.strip()

        result = await self.session.execute(
            select(SeoEntry).where(
                SeoEntry.entity_type == normalized_entity_type,
                SeoEntry.entity_id == normalized_entity_id,
                SeoEntry.locale == normalized_locale,
            )
        )
        row = result.scalar_one_or_none()
        if row is None:
            row = SeoEntry(
                entity_type=normalized_entity_type,
                entity_id=normalized_entity_id,
                locale=normalized_locale,
                meta_title=payload.meta_title,
                meta_description=payload.meta_description,
                canonical_url=payload.canonical_url,
                robots_index=payload.robots_index,
                robots_follow=payload.robots_follow,
                og_title=payload.og_title,
                og_description=payload.og_description,
                og_image_asset_id=payload.og_image_asset_id,
                twitter_card=payload.twitter_card,
                json_ld=payload.json_ld,
                status="draft",
                updated_by=self.user.id,
            )
            self.session.add(row)
        else:
            row.meta_title = payload.meta_title
            row.meta_description = payload.meta_description
            row.canonical_url = payload.canonical_url
            row.robots_index = payload.robots_index
            row.robots_follow = payload.robots_follow
            row.og_title = payload.og_title
            row.og_description = payload.og_description
            row.og_image_asset_id = payload.og_image_asset_id
            row.twitter_card = payload.twitter_card
            row.json_ld = payload.json_ld
            row.status = "draft"
            row.updated_by = self.user.id

        await self.session.flush()
        await self.session.refresh(row)
        await self._create_seo_version(row, created_by=self.user.id)

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.seo.draft_saved",
            resource_type="seo_entry",
            resource_id=row.id,
            detail={
                "entity_type": normalized_entity_type,
                "entity_id": normalized_entity_id,
                "locale": normalized_locale,
            },
        )
        await self.session.commit()
        return self._to_seo_entry_dto(row), audit.id

    async def publish_seo_entity(
        self,
        *,
        entity_type: str,
        entity_id: str,
        payload: BackofficeSeoPublishRequest,
    ) -> tuple[int, str]:
        """发布 SEO 条目。"""
        self.ensure_permission(module="seo", action="write")
        normalized_entity_type = entity_type.strip()
        normalized_entity_id = entity_id.strip()

        query = select(SeoEntry).where(
            SeoEntry.entity_type == normalized_entity_type,
            SeoEntry.entity_id == normalized_entity_id,
        )
        if payload.locale:
            normalized_locale = payload.locale.strip()
            query = query.where(SeoEntry.locale == normalized_locale)

        rows = list((await self.session.execute(query)).scalars().all())
        if not rows:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="seo entity not found")

        publish_time = datetime.now(tz=UTC)
        for row in rows:
            row.status = "published"
            row.updated_by = self.user.id
            row.published_by = self.user.id
            row.published_at = publish_time
            await self.session.flush()
            await self.session.refresh(row)
            await self._create_seo_version(row, created_by=self.user.id)

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.seo.published",
            resource_type="seo_entry",
            resource_id=f"{normalized_entity_type}:{normalized_entity_id}",
            detail={"locale": payload.locale, "count": len(rows)},
        )
        await self.session.commit()
        return len(rows), audit.id

    async def list_seo_versions(
        self,
        *,
        entity_type: str,
        entity_id: str,
        locale: str | None,
    ) -> BackofficeSeoVersionListDTO:
        """读取 SEO 历史版本。"""
        self.ensure_permission(module="seo", action="read")
        normalized_entity_type = entity_type.strip()
        normalized_entity_id = entity_id.strip()

        query = (
            select(SeoEntryVersion, SeoEntry.locale)
            .join(SeoEntry, SeoEntry.id == SeoEntryVersion.seo_entry_id)
            .where(
                SeoEntry.entity_type == normalized_entity_type,
                SeoEntry.entity_id == normalized_entity_id,
            )
            .order_by(SeoEntryVersion.created_at.desc())
        )
        if locale:
            query = query.where(SeoEntry.locale == locale.strip())

        rows = list((await self.session.execute(query)).all())
        return BackofficeSeoVersionListDTO(
            entity_type=normalized_entity_type,
            entity_id=normalized_entity_id,
            items=[
                BackofficeSeoVersionItemDTO(
                    id=version.id,
                    locale=version_locale,
                    version=version.version,
                    snapshot=self._as_dict(version.snapshot),
                    created_at=version.created_at,
                    created_by=version.created_by,
                )
                for version, version_locale in rows
            ],
        )

    async def rollback_seo_entity(
        self,
        *,
        entity_type: str,
        entity_id: str,
        payload: BackofficeSeoRollbackRequest,
    ) -> tuple[BackofficeSeoEntryDTO, str]:
        """回滚 SEO 到指定版本。"""
        self.ensure_permission(module="seo", action="write")
        normalized_entity_type = entity_type.strip()
        normalized_entity_id = entity_id.strip()
        normalized_locale = payload.locale.strip()

        row = (
            await self.session.execute(
                select(SeoEntry).where(
                    SeoEntry.entity_type == normalized_entity_type,
                    SeoEntry.entity_id == normalized_entity_id,
                    SeoEntry.locale == normalized_locale,
                )
            )
        ).scalar_one_or_none()
        if row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="seo entity not found")

        version_row = (
            await self.session.execute(
                select(SeoEntryVersion).where(
                    SeoEntryVersion.seo_entry_id == row.id,
                    SeoEntryVersion.version == payload.version,
                )
            )
        ).scalar_one_or_none()
        if version_row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="seo version not found")

        self._apply_seo_snapshot(row, self._as_dict(version_row.snapshot))
        row.status = "draft"
        row.updated_by = self.user.id
        await self.session.flush()
        await self.session.refresh(row)
        await self._create_seo_version(row, created_by=self.user.id)

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.seo.rollback",
            resource_type="seo_entry",
            resource_id=row.id,
            detail={"version": payload.version, "locale": normalized_locale},
        )
        await self.session.commit()
        return self._to_seo_entry_dto(row), audit.id

    async def validate_seo_payload(self, *, payload: BackofficeSeoValidateRequest) -> BackofficeSeoValidateResultDTO:
        """执行 SEO 字段规则校验。"""
        self.ensure_permission(module="seo", action="write")
        issues: list[BackofficeSeoValidationIssueDTO] = []

        title_length = len(payload.meta_title.strip())
        if title_length > 60:
            issues.append(
                BackofficeSeoValidationIssueDTO(
                    code="SEO_TITLE_TOO_LONG",
                    level="warning",
                    field="meta_title",
                    message="meta_title 建议不超过 60 字符。",
                )
            )
        if title_length < 10:
            issues.append(
                BackofficeSeoValidationIssueDTO(
                    code="SEO_TITLE_TOO_SHORT",
                    level="warning",
                    field="meta_title",
                    message="meta_title 建议不少于 10 字符。",
                )
            )

        description_length = len(payload.meta_description.strip())
        if description_length > 160:
            issues.append(
                BackofficeSeoValidationIssueDTO(
                    code="SEO_DESCRIPTION_TOO_LONG",
                    level="warning",
                    field="meta_description",
                    message="meta_description 建议不超过 160 字符。",
                )
            )
        if description_length < 50:
            issues.append(
                BackofficeSeoValidationIssueDTO(
                    code="SEO_DESCRIPTION_TOO_SHORT",
                    level="warning",
                    field="meta_description",
                    message="meta_description 建议不少于 50 字符。",
                )
            )

        canonical = (payload.canonical_url or "").strip()
        if canonical and not (canonical.startswith("https://") or canonical.startswith("http://")):
            issues.append(
                BackofficeSeoValidationIssueDTO(
                    code="SEO_CANONICAL_INVALID",
                    level="error",
                    field="canonical_url",
                    message="canonical_url 必须是以 http:// 或 https:// 开头的绝对地址。",
                )
            )

        if not payload.robots_index and payload.robots_follow:
            issues.append(
                BackofficeSeoValidationIssueDTO(
                    code="SEO_ROBOTS_UNUSUAL",
                    level="warning",
                    field="robots",
                    message="当前 robots 组合为 noindex,follow, 请确认是否符合预期。",
                )
            )

        has_error = any(issue.level == "error" for issue in issues)
        return BackofficeSeoValidateResultDTO(passed=not has_error, issues=issues)

    async def bootstrap_seo_entries(self, *, overwrite: bool) -> tuple[int, int, int, str]:
        """
        从 Payload 内容集合初始化 SEO 条目。

        约束:
        1. 仅导入已有内容页的 `seoMeta` 结构, 不推断缺失字段;
        2. 默认只补齐缺失条目, `overwrite=True` 时才覆盖已存在条目;
        3. 初始化结果写入统一审计, 方便回溯本次批量导入影响范围。
        """
        self.ensure_permission(module="seo", action="write")

        plans: list[tuple[str, str, str]] = [
            (settings.PAYLOAD_COLLECTION_HOME_PAGE, "home-pages", "home"),
            (settings.PAYLOAD_COLLECTION_PRICING_PAGE, "pricing-pages", "pricing"),
            (settings.PAYLOAD_COLLECTION_FAQ_PAGE, "faq-pages", "faq"),
            (settings.PAYLOAD_COLLECTION_BLOGS_PAGE, "blogs-pages", "blogs"),
            (settings.PAYLOAD_COLLECTION_BLOG_POST, "blog-posts", "post"),
        ]

        created_count = 0
        updated_count = 0
        skipped_count = 0

        for collection, entity_type, fallback_entity_id in plans:
            payload = await self._payload_request(
                "GET",
                f"/api/{collection}",
                params={"limit": "200", "page": "1", "locale": "all", "sort": "-updatedAt"},
            )
            docs = self._as_dict_list(payload.get("docs"))
            for doc in docs:
                entity_id = self._resolve_seo_bootstrap_entity_id(doc=doc, fallback=fallback_entity_id)
                rows = self._extract_seo_bootstrap_rows(entity_type=entity_type, entity_id=entity_id, doc=doc)
                for row_data in rows:
                    current_row = (
                        await self.session.execute(
                            select(SeoEntry).where(
                                SeoEntry.entity_type == entity_type,
                                SeoEntry.entity_id == entity_id,
                                SeoEntry.locale == row_data["locale"],
                            )
                        )
                    ).scalar_one_or_none()

                    if current_row and not overwrite:
                        skipped_count += 1
                        continue

                    if current_row is None:
                        current_row = SeoEntry(
                            entity_type=entity_type,
                            entity_id=entity_id,
                            locale=row_data["locale"],
                            meta_title=row_data["meta_title"],
                            meta_description=row_data["meta_description"],
                            canonical_url=row_data["canonical_url"],
                            robots_index=row_data["robots_index"],
                            robots_follow=row_data["robots_follow"],
                            og_title=row_data["og_title"],
                            og_description=row_data["og_description"],
                            og_image_asset_id=row_data["og_image_asset_id"],
                            twitter_card=row_data["twitter_card"],
                            json_ld=row_data["json_ld"],
                            status="draft",
                            updated_by=self.user.id,
                        )
                        self.session.add(current_row)
                        await self.session.flush()
                        await self.session.refresh(current_row)
                        await self._create_seo_version(current_row, created_by=self.user.id)
                        created_count += 1
                        continue

                    current_row.meta_title = row_data["meta_title"]
                    current_row.meta_description = row_data["meta_description"]
                    current_row.canonical_url = row_data["canonical_url"]
                    current_row.robots_index = row_data["robots_index"]
                    current_row.robots_follow = row_data["robots_follow"]
                    current_row.og_title = row_data["og_title"]
                    current_row.og_description = row_data["og_description"]
                    current_row.og_image_asset_id = row_data["og_image_asset_id"]
                    current_row.twitter_card = row_data["twitter_card"]
                    current_row.json_ld = row_data["json_ld"]
                    current_row.status = "draft"
                    current_row.updated_by = self.user.id
                    await self.session.flush()
                    await self.session.refresh(current_row)
                    await self._create_seo_version(current_row, created_by=self.user.id)
                    updated_count += 1

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.seo.bootstrap",
            resource_type="seo_entry",
            resource_id="bootstrap",
            detail={
                "overwrite": overwrite,
                "created": created_count,
                "updated": updated_count,
                "skipped": skipped_count,
            },
        )
        await self.session.commit()
        return created_count, updated_count, skipped_count, audit.id

    async def list_product_catalogs(
        self,
        *,
        page: int,
        page_size: int,
        status: str | None,
        keyword: str | None,
    ) -> BackofficeProductListDTO:
        """读取产品目录列表。"""
        self.ensure_permission(module="products", action="read")

        base_query: Select[tuple[ProductCatalog]] = select(ProductCatalog)
        count_query: Select[tuple[int]] = select(func.count(ProductCatalog.id))

        if status:
            normalized_status = status.strip()
            base_query = base_query.where(ProductCatalog.status == normalized_status)
            count_query = count_query.where(ProductCatalog.status == normalized_status)
        if keyword:
            normalized_keyword = keyword.strip()
            like_keyword = f"%{normalized_keyword}%"
            keyword_condition = or_(
                ProductCatalog.tool_slug.ilike(like_keyword),
                ProductCatalog.display_name.ilike(like_keyword),
            )
            base_query = base_query.where(keyword_condition)
            count_query = count_query.where(keyword_condition)

        offset = (page - 1) * page_size
        rows_result = await self.session.execute(
            base_query.order_by(ProductCatalog.sort_order.asc(), ProductCatalog.tool_slug.asc())
            .offset(offset)
            .limit(page_size)
        )
        total_result = await self.session.execute(count_query)
        rows = list(rows_result.scalars().all())

        return BackofficeProductListDTO(
            items=[self._to_product_catalog_dto(row) for row in rows],
            total=int(total_result.scalar_one()),
            page=page,
            page_size=page_size,
        )

    async def get_product_catalog(self, *, tool_slug: str) -> BackofficeProductCatalogDTO:
        """读取单个产品目录。"""
        self.ensure_permission(module="products", action="read")
        normalized_tool_slug = tool_slug.strip()
        row = (
            await self.session.execute(select(ProductCatalog).where(ProductCatalog.tool_slug == normalized_tool_slug))
        ).scalar_one_or_none()
        if row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="product not found")
        return self._to_product_catalog_dto(row)

    async def patch_product_catalog(
        self,
        *,
        tool_slug: str,
        payload: BackofficeProductPatchRequest,
    ) -> tuple[BackofficeProductCatalogDTO, str]:
        """更新产品目录。"""
        self.ensure_permission(module="products", action="write")
        normalized_tool_slug = tool_slug.strip()
        row = (
            await self.session.execute(select(ProductCatalog).where(ProductCatalog.tool_slug == normalized_tool_slug))
        ).scalar_one_or_none()

        if row is None:
            row = ProductCatalog(
                tool_slug=normalized_tool_slug,
                display_name=payload.display_name or normalized_tool_slug,
                summary=payload.summary or normalized_tool_slug,
                status=payload.status or "draft",
                sort_order=payload.sort_order or 0,
                entry_strategy=payload.entry_strategy or "workspace_only",
                icon_asset_id=payload.icon_asset_id,
                default_locale=payload.default_locale or "en",
                updated_by=self.user.id,
            )
            self.session.add(row)
        else:
            if payload.display_name is not None:
                row.display_name = payload.display_name
            if payload.summary is not None:
                row.summary = payload.summary
            if payload.status is not None:
                row.status = payload.status
            if payload.sort_order is not None:
                row.sort_order = payload.sort_order
            if payload.entry_strategy is not None:
                row.entry_strategy = payload.entry_strategy
            if payload.icon_asset_id is not None:
                row.icon_asset_id = payload.icon_asset_id
            if payload.default_locale is not None:
                row.default_locale = payload.default_locale
            row.updated_by = self.user.id

        await self.session.flush()
        await self.session.refresh(row)

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.products.updated",
            resource_type="product_catalog",
            resource_id=row.id,
            detail={"tool_slug": normalized_tool_slug},
        )
        await self.session.commit()
        return self._to_product_catalog_dto(row), audit.id

    async def reorder_product_catalogs(
        self,
        *,
        items: list[BackofficeProductReorderItem],
    ) -> tuple[int, str]:
        """批量更新产品排序。"""
        self.ensure_permission(module="products", action="write")
        if not items:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="reorder items cannot be empty",
            )

        slug_to_order = {item.tool_slug.strip(): item.sort_order for item in items}
        result = await self.session.execute(
            select(ProductCatalog).where(ProductCatalog.tool_slug.in_(slug_to_order.keys()))
        )
        rows = list(result.scalars().all())
        row_map = {row.tool_slug: row for row in rows}
        missing = sorted(set(slug_to_order.keys()) - set(row_map.keys()))
        if missing:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"product not found: {missing}")

        for tool_slug, sort_order in slug_to_order.items():
            row = row_map[tool_slug]
            row.sort_order = sort_order
            row.updated_by = self.user.id

        await self.session.flush()
        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.products.reordered",
            resource_type="product_catalog",
            resource_id=None,
            detail={"count": len(slug_to_order)},
        )
        await self.session.commit()
        return len(slug_to_order), audit.id

    async def publish_product_catalog(self, *, tool_slug: str) -> tuple[BackofficeProductCatalogDTO, str]:
        """发布产品目录条目。"""
        self.ensure_permission(module="products", action="write")
        normalized_tool_slug = tool_slug.strip()
        row = (
            await self.session.execute(select(ProductCatalog).where(ProductCatalog.tool_slug == normalized_tool_slug))
        ).scalar_one_or_none()
        if row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="product not found")

        row.status = "published"
        row.updated_by = self.user.id
        row.published_at = datetime.now(tz=UTC)
        await self.session.flush()
        await self.session.refresh(row)

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.products.published",
            resource_type="product_catalog",
            resource_id=row.id,
            detail={"tool_slug": normalized_tool_slug},
        )
        await self.session.commit()
        return self._to_product_catalog_dto(row), audit.id

    async def list_runtime_configs(
        self,
        *,
        page: int,
        page_size: int,
        status: str | None,
        keyword: str | None,
    ) -> BackofficeRuntimeConfigListDTO:
        """读取运行配置列表。"""
        self.ensure_permission(module="runtime_config", action="read")
        base_query: Select[tuple[ToolRuntimeConfig]] = select(ToolRuntimeConfig)
        count_query: Select[tuple[int]] = select(func.count(ToolRuntimeConfig.id))

        if status:
            normalized_status = status.strip()
            base_query = base_query.where(ToolRuntimeConfig.status == normalized_status)
            count_query = count_query.where(ToolRuntimeConfig.status == normalized_status)
        if keyword:
            normalized_keyword = keyword.strip()
            like_keyword = f"%{normalized_keyword}%"
            keyword_condition = ToolRuntimeConfig.tool_slug.ilike(like_keyword)
            base_query = base_query.where(keyword_condition)
            count_query = count_query.where(keyword_condition)

        offset = (page - 1) * page_size
        rows_result = await self.session.execute(
            base_query.order_by(ToolRuntimeConfig.tool_slug.asc()).offset(offset).limit(page_size)
        )
        total_result = await self.session.execute(count_query)
        rows = list(rows_result.scalars().all())

        return BackofficeRuntimeConfigListDTO(
            items=[self._to_runtime_config_dto(row) for row in rows],
            total=int(total_result.scalar_one()),
            page=page,
            page_size=page_size,
        )

    async def get_runtime_config(self, *, tool_slug: str) -> BackofficeRuntimeConfigDTO:
        """读取单工具运行配置。"""
        self.ensure_permission(module="runtime_config", action="read")
        normalized_tool_slug = tool_slug.strip()
        row = (
            await self.session.execute(
                select(ToolRuntimeConfig).where(ToolRuntimeConfig.tool_slug == normalized_tool_slug)
            )
        ).scalar_one_or_none()
        if row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="runtime config not found")
        return self._to_runtime_config_dto(row)

    async def save_runtime_config(
        self,
        *,
        tool_slug: str,
        payload: BackofficeRuntimeConfigSaveRequest,
    ) -> tuple[BackofficeRuntimeConfigDTO, str]:
        """保存运行配置草稿。"""
        self.ensure_permission(module="runtime_config", action="write")
        normalized_tool_slug = tool_slug.strip()
        row = (
            await self.session.execute(
                select(ToolRuntimeConfig).where(ToolRuntimeConfig.tool_slug == normalized_tool_slug)
            )
        ).scalar_one_or_none()

        if row is None:
            row = ToolRuntimeConfig(
                tool_slug=normalized_tool_slug,
                primary_provider=payload.primary_provider,
                primary_model=payload.primary_model,
                fallback_provider=payload.fallback_provider,
                fallback_model=payload.fallback_model,
                timeout_seconds=payload.timeout_seconds,
                retry_policy=payload.retry_policy,
                cost_guardrail=payload.cost_guardrail,
                status="draft",
                updated_by=self.user.id,
            )
            self.session.add(row)
        else:
            row.primary_provider = payload.primary_provider
            row.primary_model = payload.primary_model
            row.fallback_provider = payload.fallback_provider
            row.fallback_model = payload.fallback_model
            row.timeout_seconds = payload.timeout_seconds
            row.retry_policy = payload.retry_policy
            row.cost_guardrail = payload.cost_guardrail
            row.status = "draft"
            row.updated_by = self.user.id

        await self.session.flush()
        await self.session.refresh(row)
        await self._create_runtime_config_version(row, created_by=self.user.id)

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.runtime_config.draft_saved",
            resource_type="tool_runtime_config",
            resource_id=row.id,
            detail={"tool_slug": normalized_tool_slug},
        )
        await self.session.commit()
        return self._to_runtime_config_dto(row), audit.id

    async def publish_runtime_config(self, *, tool_slug: str) -> tuple[BackofficeRuntimeConfigDTO, str]:
        """发布运行配置。"""
        self.ensure_permission(module="runtime_config", action="write")
        normalized_tool_slug = tool_slug.strip()
        row = (
            await self.session.execute(
                select(ToolRuntimeConfig).where(ToolRuntimeConfig.tool_slug == normalized_tool_slug)
            )
        ).scalar_one_or_none()
        if row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="runtime config not found")

        row.status = "published"
        row.updated_by = self.user.id
        row.published_by = self.user.id
        row.published_at = datetime.now(tz=UTC)
        await self.session.flush()
        await self.session.refresh(row)
        await self._create_runtime_config_version(row, created_by=self.user.id)

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.runtime_config.published",
            resource_type="tool_runtime_config",
            resource_id=row.id,
            detail={"tool_slug": normalized_tool_slug},
        )
        await self.session.commit()
        return self._to_runtime_config_dto(row), audit.id

    async def list_runtime_config_versions(self, *, tool_slug: str) -> BackofficeRuntimeConfigVersionListDTO:
        """读取运行配置历史版本。"""
        self.ensure_permission(module="runtime_config", action="read")
        normalized_tool_slug = tool_slug.strip()
        row = (
            await self.session.execute(
                select(ToolRuntimeConfig).where(ToolRuntimeConfig.tool_slug == normalized_tool_slug)
            )
        ).scalar_one_or_none()
        if row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="runtime config not found")

        version_rows = list(
            (
                await self.session.execute(
                    select(ToolRuntimeConfigVersion)
                    .where(ToolRuntimeConfigVersion.config_id == row.id)
                    .order_by(ToolRuntimeConfigVersion.created_at.desc())
                )
            ).scalars().all()
        )
        return BackofficeRuntimeConfigVersionListDTO(
            tool_slug=normalized_tool_slug,
            items=[
                BackofficeRuntimeConfigVersionItemDTO(
                    id=version.id,
                    version=version.version,
                    snapshot=self._as_dict(version.snapshot),
                    created_at=version.created_at,
                    created_by=version.created_by,
                )
                for version in version_rows
            ],
        )

    async def rollback_runtime_config(
        self,
        *,
        tool_slug: str,
        version: int,
    ) -> tuple[BackofficeRuntimeConfigDTO, str]:
        """回滚运行配置到指定版本。"""
        self.ensure_permission(module="runtime_config", action="write")
        normalized_tool_slug = tool_slug.strip()
        row = (
            await self.session.execute(
                select(ToolRuntimeConfig).where(ToolRuntimeConfig.tool_slug == normalized_tool_slug)
            )
        ).scalar_one_or_none()
        if row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="runtime config not found")

        version_row = (
            await self.session.execute(
                select(ToolRuntimeConfigVersion).where(
                    ToolRuntimeConfigVersion.config_id == row.id,
                    ToolRuntimeConfigVersion.version == version,
                )
            )
        ).scalar_one_or_none()
        if version_row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="runtime config version not found")

        self._apply_runtime_config_snapshot(row, self._as_dict(version_row.snapshot))
        row.status = "draft"
        row.updated_by = self.user.id
        await self.session.flush()
        await self.session.refresh(row)
        await self._create_runtime_config_version(row, created_by=self.user.id)

        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.runtime_config.rollback",
            resource_type="tool_runtime_config",
            resource_id=row.id,
            detail={"version": version, "tool_slug": normalized_tool_slug},
        )
        await self.session.commit()
        return self._to_runtime_config_dto(row), audit.id

    def _resolve_seo_bootstrap_entity_id(self, *, doc: dict[str, object], fallback: str) -> str:
        """
        统一解析 SEO 实体 ID, 优先读业务字段, 缺失时回退到约定默认值。
        """
        for key in ("slug", "toolSlug", "path"):
            candidate = self._extract_display_text(doc.get(key))
            if candidate:
                return candidate
        raw_id = self._as_nullable_string(doc.get("id"))
        if raw_id:
            return raw_id
        return fallback

    def _extract_seo_bootstrap_rows(
        self,
        *,
        entity_type: str,
        entity_id: str,
        doc: dict[str, object],
    ) -> list[SeoBootstrapRow]:
        """
        从 Payload 文档中提取可导入的 SEO 行。

        说明:
        - 仅处理 `seoMeta` 结构化字段;
        - 必须同时具备 `metaTitle` 与 `metaDescription`;
        - locale 集合以标题/描述字段为准, 避免生成无效空条目。
        """
        _ = entity_type  # 保留参数, 便于后续按类型做差异处理。
        if not entity_id.strip():
            return []
        seo_meta = self._as_dict(doc.get("seoMeta"))
        if not seo_meta:
            return []

        title_by_locale = self._extract_localized_string_map(seo_meta.get("metaTitle"))
        description_by_locale = self._extract_localized_string_map(seo_meta.get("metaDescription"))
        if not title_by_locale or not description_by_locale:
            return []

        canonical_by_locale = self._extract_localized_string_map(seo_meta.get("canonical"))
        path_by_locale = self._extract_localized_string_map(seo_meta.get("path"))
        og_payload = self._as_dict(seo_meta.get("og"))
        og_title_by_locale = self._extract_localized_string_map(og_payload.get("title"))
        og_description_by_locale = self._extract_localized_string_map(og_payload.get("description"))
        og_image_by_locale = self._extract_localized_string_map(og_payload.get("image"))
        json_ld_by_locale = self._extract_localized_json_map(seo_meta.get("jsonLd"))

        robots_payload = self._as_dict(seo_meta.get("robots"))
        robots_index = bool(robots_payload.get("index", True))
        robots_follow = bool(robots_payload.get("follow", True))
        twitter_card = self._as_nullable_string(self._as_dict(seo_meta.get("twitter")).get("card"))

        preferred_locales = [
            locale
            for locale in _SEO_BOOTSTRAP_LOCALES
            if locale in title_by_locale or locale in description_by_locale
        ]
        discovered_locales = sorted(set(title_by_locale) | set(description_by_locale))
        locales = preferred_locales + [locale for locale in discovered_locales if locale not in preferred_locales]

        rows: list[SeoBootstrapRow] = []
        for locale in locales:
            meta_title = title_by_locale.get(locale) or next(iter(title_by_locale.values()), "")
            meta_description = description_by_locale.get(locale) or next(iter(description_by_locale.values()), "")
            if not meta_title or not meta_description:
                continue

            canonical_url = (
                canonical_by_locale.get(locale)
                or path_by_locale.get(locale)
                or next(iter(canonical_by_locale.values()), None)
                or next(iter(path_by_locale.values()), None)
            )
            rows.append(
                SeoBootstrapRow(
                    locale=locale,
                    meta_title=meta_title,
                    meta_description=meta_description,
                    canonical_url=canonical_url,
                    robots_index=robots_index,
                    robots_follow=robots_follow,
                    og_title=og_title_by_locale.get(locale) or next(iter(og_title_by_locale.values()), None),
                    og_description=og_description_by_locale.get(locale)
                    or next(iter(og_description_by_locale.values()), None),
                    og_image_asset_id=og_image_by_locale.get(locale) or next(iter(og_image_by_locale.values()), None),
                    twitter_card=twitter_card,
                    json_ld=json_ld_by_locale.get(locale) or next(iter(json_ld_by_locale.values()), {}),
                )
            )
        return rows

    def _to_role_assignment(self, user: AdminUser) -> BackofficeRoleAssignmentDTO:
        return BackofficeRoleAssignmentDTO(
            id=user.id,
            email=user.email,
            name=user.name,
            role=self._resolve_admin_role(user.role),
            raw_cms_role=user.role,
            backoffice_enabled=user.is_active,
            last_backoffice_login_at=user.last_login_at,
        )

    def _to_seo_entry_dto(self, row: SeoEntry) -> BackofficeSeoEntryDTO:
        return BackofficeSeoEntryDTO(
            id=row.id,
            entity_type=row.entity_type,
            entity_id=row.entity_id,
            locale=row.locale,
            meta_title=row.meta_title,
            meta_description=row.meta_description,
            canonical_url=row.canonical_url,
            robots_index=row.robots_index,
            robots_follow=row.robots_follow,
            og_title=row.og_title,
            og_description=row.og_description,
            og_image_asset_id=row.og_image_asset_id,
            twitter_card=row.twitter_card,
            json_ld=row.json_ld,
            status=row.status,
            updated_by=row.updated_by,
            published_by=row.published_by,
            published_at=row.published_at,
            created_at=row.created_at,
        )

    def _build_seo_snapshot(self, row: SeoEntry) -> dict[str, object]:
        return {
            "meta_title": row.meta_title,
            "meta_description": row.meta_description,
            "canonical_url": row.canonical_url,
            "robots_index": row.robots_index,
            "robots_follow": row.robots_follow,
            "og_title": row.og_title,
            "og_description": row.og_description,
            "og_image_asset_id": row.og_image_asset_id,
            "twitter_card": row.twitter_card,
            "json_ld": row.json_ld or {},
            "status": row.status,
            "published_by": row.published_by,
            "published_at": row.published_at.isoformat() if row.published_at else None,
        }

    async def _create_seo_version(self, row: SeoEntry, *, created_by: str | None) -> SeoEntryVersion:
        current_version = await self.session.execute(
            select(func.max(SeoEntryVersion.version)).where(SeoEntryVersion.seo_entry_id == row.id)
        )
        next_version = int(current_version.scalar() or 0) + 1
        version_row = SeoEntryVersion(
            seo_entry_id=row.id,
            version=next_version,
            snapshot=self._build_seo_snapshot(row),
            created_by=created_by,
        )
        self.session.add(version_row)
        await self.session.flush()
        return version_row

    def _apply_seo_snapshot(self, row: SeoEntry, snapshot: dict[str, object]) -> None:
        row.meta_title = self._as_nullable_string(snapshot.get("meta_title")) or row.meta_title
        row.meta_description = self._as_nullable_string(snapshot.get("meta_description")) or row.meta_description
        row.canonical_url = self._as_nullable_string(snapshot.get("canonical_url"))
        row.robots_index = bool(snapshot.get("robots_index", True))
        row.robots_follow = bool(snapshot.get("robots_follow", True))
        row.og_title = self._as_nullable_string(snapshot.get("og_title"))
        row.og_description = self._as_nullable_string(snapshot.get("og_description"))
        row.og_image_asset_id = self._as_nullable_string(snapshot.get("og_image_asset_id"))
        row.twitter_card = self._as_nullable_string(snapshot.get("twitter_card"))
        json_ld = snapshot.get("json_ld")
        row.json_ld = self._as_dict(json_ld) if isinstance(json_ld, dict) else {}
        row.status = self._as_nullable_string(snapshot.get("status")) or "draft"
        row.published_by = self._as_nullable_string(snapshot.get("published_by"))
        row.published_at = self._as_optional_datetime(snapshot.get("published_at"))

    def _to_product_catalog_dto(self, row: ProductCatalog) -> BackofficeProductCatalogDTO:
        return BackofficeProductCatalogDTO(
            id=row.id,
            tool_slug=row.tool_slug,
            display_name=row.display_name,
            summary=row.summary,
            status=row.status,
            sort_order=row.sort_order,
            entry_strategy=row.entry_strategy,
            icon_asset_id=row.icon_asset_id,
            default_locale=row.default_locale,
            updated_by=row.updated_by,
            published_at=row.published_at,
            created_at=row.created_at,
        )

    def _to_runtime_config_dto(self, row: ToolRuntimeConfig) -> BackofficeRuntimeConfigDTO:
        return BackofficeRuntimeConfigDTO(
            id=row.id,
            tool_slug=row.tool_slug,
            primary_provider=row.primary_provider,
            primary_model=row.primary_model,
            fallback_provider=row.fallback_provider,
            fallback_model=row.fallback_model,
            timeout_seconds=row.timeout_seconds,
            retry_policy=row.retry_policy,
            cost_guardrail=row.cost_guardrail,
            status=row.status,
            updated_by=row.updated_by,
            published_by=row.published_by,
            published_at=row.published_at,
            created_at=row.created_at,
        )

    def _build_runtime_config_snapshot(self, row: ToolRuntimeConfig) -> dict[str, object]:
        return {
            "primary_provider": row.primary_provider,
            "primary_model": row.primary_model,
            "fallback_provider": row.fallback_provider,
            "fallback_model": row.fallback_model,
            "timeout_seconds": row.timeout_seconds,
            "retry_policy": row.retry_policy,
            "cost_guardrail": row.cost_guardrail,
            "status": row.status,
            "published_by": row.published_by,
            "published_at": row.published_at.isoformat() if row.published_at else None,
        }

    async def _create_runtime_config_version(
        self,
        row: ToolRuntimeConfig,
        *,
        created_by: str | None,
    ) -> ToolRuntimeConfigVersion:
        current_version = await self.session.execute(
            select(func.max(ToolRuntimeConfigVersion.version)).where(ToolRuntimeConfigVersion.config_id == row.id)
        )
        next_version = int(current_version.scalar() or 0) + 1
        version_row = ToolRuntimeConfigVersion(
            config_id=row.id,
            version=next_version,
            snapshot=self._build_runtime_config_snapshot(row),
            created_by=created_by,
        )
        self.session.add(version_row)
        await self.session.flush()
        return version_row

    def _apply_runtime_config_snapshot(self, row: ToolRuntimeConfig, snapshot: dict[str, object]) -> None:
        row.primary_provider = self._as_nullable_string(snapshot.get("primary_provider")) or row.primary_provider
        row.primary_model = self._as_nullable_string(snapshot.get("primary_model")) or row.primary_model
        row.fallback_provider = self._as_nullable_string(snapshot.get("fallback_provider"))
        row.fallback_model = self._as_nullable_string(snapshot.get("fallback_model"))
        row.timeout_seconds = self._as_int(snapshot.get("timeout_seconds"), default=row.timeout_seconds)
        retry_policy = snapshot.get("retry_policy")
        row.retry_policy = self._as_dict(retry_policy) if isinstance(retry_policy, dict) else {}
        cost_guardrail = snapshot.get("cost_guardrail")
        row.cost_guardrail = self._as_dict(cost_guardrail) if isinstance(cost_guardrail, dict) else {}
        row.status = self._as_nullable_string(snapshot.get("status")) or "draft"
        row.published_by = self._as_nullable_string(snapshot.get("published_by"))
        row.published_at = self._as_optional_datetime(snapshot.get("published_at"))

    def _validate_ops_config(self, data: dict[str, object]) -> None:
        """
        运营配置最小结构化校验。

        当前校验项:
        1. redirects.from 唯一, 防止冲突覆盖;
        2. experiments.key 唯一, 防止实验键漂移。
        """
        redirects = self._as_dict_list(data.get("redirects"))
        redirect_keys: set[str] = set()
        duplicate_redirects: set[str] = set()
        for item in redirects:
            source = self._as_nullable_string(item.get("from"))
            if not source:
                continue
            if source in redirect_keys:
                duplicate_redirects.add(source)
            redirect_keys.add(source)
        if duplicate_redirects:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"redirects contain duplicated source path: {sorted(duplicate_redirects)}",
            )

        experiments = self._as_dict_list(data.get("experiments"))
        experiment_keys: set[str] = set()
        duplicate_experiments: set[str] = set()
        for item in experiments:
            key = self._as_nullable_string(item.get("key"))
            if not key:
                continue
            if key in experiment_keys:
                duplicate_experiments.add(key)
            experiment_keys.add(key)
        if duplicate_experiments:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"experiments contain duplicated key: {sorted(duplicate_experiments)}",
            )

    def _ensure_allowed_collection(self, collection: str) -> str:
        normalized = collection.strip()
        if normalized not in _CONTENT_COLLECTIONS:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="content collection not found")
        return normalized

    async def _payload_request(
        self,
        method: Literal["GET", "POST", "PATCH"],
        path: str,
        *,
        params: dict[str, str] | None = None,
        json_data: dict[str, object] | None = None,
        allow_admin_jwt: bool = False,
    ) -> dict[str, object]:
        """
        统一代理 Payload 请求。

        设计说明:
        1. 默认优先走 API Key 方案, 保持与现有公开集合的兼容;
        2. 某些版本接口只允许 Payload 管理员 JWT 读取, 因此按需追加管理员 JWT 作为兜底;
        3. 所有网络层异常都收口为 502, 避免浏览器直接暴露上游细节。
        """
        base_url = (settings.PAYLOAD_INTERNAL_BASE_URL or settings.PAYLOAD_PUBLIC_SERVER_URL or "").rstrip("/")
        if not base_url:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="payload endpoint is not configured",
            )

        url = f"{base_url}{path}"
        header_candidates = self._build_payload_header_candidates()
        if allow_admin_jwt:
            admin_jwt_header = await self._build_payload_admin_jwt_header(base_url=base_url)
            if admin_jwt_header:
                header_candidates = [admin_jwt_header, *header_candidates]
        last_error = "payload request failed"

        timeout_seconds = max(float(settings.PAYLOAD_HTTP_TIMEOUT_SECONDS), 5.0)
        timeout = httpx.Timeout(timeout_seconds, connect=5.0)
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                for candidate in header_candidates:
                    headers = {"Content-Type": "application/json", **candidate}
                    response = await client.request(method, url, params=params, json=json_data, headers=headers)
                    if response.status_code < 400:
                        return self._as_dict(response.json())

                    last_error = f"payload request failed: {response.status_code}"
                    if response.status_code in {401, 403} and len(header_candidates) > 1:
                        continue
                    break
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="payload request failed: upstream unavailable",
            ) from exc

        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=last_error)

    def _unwrap_payload_doc(self, payload: dict[str, object]) -> dict[str, object]:
        """
        统一兼容 Payload 写接口返回结构差异。

        已观察到同一集合在不同参数组合下可能返回:
        - 直接文档对象: `{ id, ... }`
        - 包装结构: `{ doc: { id, ... }, message: ... }`
        后台契约要求稳定输出文档对象, 因此在服务层统一解包。
        """

        nested_doc = payload.get("doc")
        if isinstance(nested_doc, dict):
            return self._as_dict(nested_doc)
        return payload

    def _build_payload_header_candidates(self) -> list[dict[str, str]]:
        api_key = (settings.PAYLOAD_API_KEY or "").strip()
        if not api_key:
            return [{}]

        mode = settings.PAYLOAD_API_KEY_HEADER_MODE.strip().lower()
        if mode == "bearer":
            return [{"Authorization": f"Bearer {api_key}"}]
        if mode == "payload-api-key":
            return [{"x-payload-api-key": api_key}]
        if mode == "legacy-users-api-key":
            return [{"Authorization": f"users API-Key {api_key}"}]

        return [
            {"Authorization": f"Bearer {api_key}"},
            {"x-payload-api-key": api_key},
            {"Authorization": f"users API-Key {api_key}"},
        ]

    async def _build_payload_admin_jwt_header(self, *, base_url: str) -> dict[str, str] | None:
        """
        为版本读取这类受限接口申请管理员 JWT。

        注意:
        - 这里只作为后端 BFF 的受控兜底手段, 不把管理员令牌暴露给前端;
        - 若管理员账号未配置或登录失败, 返回 `None`, 调用方再按普通鉴权策略继续尝试。
        """
        email = (settings.PAYLOAD_ADMIN_EMAIL or "").strip().lower()
        password = (settings.PAYLOAD_ADMIN_PASSWORD or "").strip()
        if not email or not password:
            return None

        timeout_seconds = max(float(settings.PAYLOAD_HTTP_TIMEOUT_SECONDS), 5.0)
        timeout = httpx.Timeout(timeout_seconds, connect=5.0)
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.post(
                    f"{base_url}/api/users/login",
                    json={"email": email, "password": password},
                    headers={"Content-Type": "application/json"},
                )
        except httpx.HTTPError:
            return None

        if response.status_code >= 400:
            return None

        payload = self._as_dict(response.json())
        token = self._as_nullable_string(payload.get("token"))
        if not token:
            return None

        return {"Authorization": f"JWT {token}"}

    @staticmethod
    def _as_dict(value: object) -> dict[str, object]:
        if isinstance(value, dict):
            return {str(key): item for key, item in value.items()}
        return {}

    @staticmethod
    def _as_dict_list(value: object) -> list[dict[str, object]]:
        if not isinstance(value, list):
            return []
        return [item for item in value if isinstance(item, dict)]

    @staticmethod
    def _as_nullable_string(value: object) -> str | None:
        if isinstance(value, str):
            normalized = value.strip()
            return normalized if normalized else None
        return None

    @staticmethod
    def _extract_display_text(value: object) -> str | None:
        if isinstance(value, str):
            normalized = value.strip()
            return normalized if normalized else None
        if not isinstance(value, dict):
            return None
        for locale_key in ("zh-CN", "en", "fr", "es"):
            locale_value = value.get(locale_key)
            if isinstance(locale_value, str) and locale_value.strip():
                return locale_value.strip()
        for locale_value in value.values():
            if isinstance(locale_value, str) and locale_value.strip():
                return locale_value.strip()
        return None

    @staticmethod
    def _extract_localized_string_map(value: object) -> dict[str, str]:
        if isinstance(value, str):
            normalized = value.strip()
            return {"en": normalized} if normalized else {}
        if not isinstance(value, dict):
            return {}

        result: dict[str, str] = {}
        for key, item in value.items():
            if isinstance(item, str):
                normalized = item.strip()
                if normalized:
                    result[str(key)] = normalized
        return result

    @staticmethod
    def _extract_localized_json_map(value: object) -> dict[str, dict[str, object]]:
        if not isinstance(value, dict):
            return {}

        result: dict[str, dict[str, object]] = {}
        for key, item in value.items():
            if isinstance(item, dict):
                result[str(key)] = {str(child_key): child_value for child_key, child_value in item.items()}
        return result

    @staticmethod
    def _resolve_admin_role(raw_role: str | None) -> BackofficeRole:
        _ = raw_role
        return "admin"

    @staticmethod
    def create_meta(
        *,
        request_id: str,
        operator: str,
        audit_ref: str | None = None,
    ) -> BackofficeMeta:
        """构造统一元信息。"""
        return BackofficeMeta(
            request_id=request_id,
            action_id=str(uuid4()),
            operator=operator,
            timestamp=datetime.now(tz=UTC),
            audit_ref=audit_ref,
        )

    @staticmethod
    def _as_int(value: object, *, default: int) -> int:
        if isinstance(value, bool):
            return int(value)
        if isinstance(value, int):
            return value
        if isinstance(value, float):
            return int(value)
        if isinstance(value, str):
            normalized = value.strip()
            if normalized:
                try:
                    return int(normalized)
                except ValueError:
                    return default
        return default

    @staticmethod
    def _as_optional_datetime(value: object) -> datetime | None:
        if isinstance(value, datetime):
            return value
        if isinstance(value, str):
            normalized = value.strip()
            if not normalized:
                return None
            try:
                return datetime.fromisoformat(normalized.replace("Z", "+00:00"))
            except ValueError:
                return None
        return None
