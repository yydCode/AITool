"""Backoffice 统一后台业务服务。"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Literal
from uuid import uuid4

import httpx
from fastapi import HTTPException, status
from sqlalchemy import distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import AdminUser, CreditLedger, Subscription, UsageLog, User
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
    BackofficeRecentAuditItem,
    BackofficeRole,
    BackofficeRoleAssignmentDTO,
    BackofficeVersionItemDTO,
    BackofficeVersionListDTO,
)
from app.services.metrics_service import MetricsService

BackofficeModule = Literal["overview", "content", "ops", "billing", "compliance", "audit", "access"]
BackofficeAction = Literal["read", "write"]

_ROLE_PERMISSIONS: dict[BackofficeRole, dict[BackofficeModule, set[BackofficeAction]]] = {
    "owner": {
        "overview": {"read"},
        "content": {"read", "write"},
        "ops": {"read", "write"},
        "billing": {"read"},
        "compliance": {"read", "write"},
        "audit": {"read"},
        "access": {"read", "write"},
    },
    "editor": {
        "overview": {"read"},
        "content": {"read", "write"},
        "ops": {"read", "write"},
        "billing": {"read"},
        "compliance": set(),
        "audit": {"read"},
        "access": set(),
    },
    "analyst": {
        "overview": {"read"},
        "content": set(),
        "ops": set(),
        "billing": {"read"},
        "compliance": set(),
        "audit": {"read"},
        "access": set(),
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


def resolve_backoffice_role(raw_cms_role: str | None) -> BackofficeRole:
    """
    统一 CMS 角色到后台 RBAC 角色。

    历史兼容:
    - `admin` -> owner
    - `seo` -> analyst
    """
    normalized = (raw_cms_role or "").strip().lower()
    if normalized in {"owner", "admin"}:
        return "owner"
    if normalized in {"analyst", "seo"}:
        return "analyst"
    return "editor"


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
        if doc_id:
            payload = await self._payload_request(
                "PATCH",
                f"/api/{normalized_collection}/{doc_id}",
                json_data=payload_data,
            )
            operation = "backoffice.content.draft_saved"
        else:
            payload = await self._payload_request("POST", f"/api/{normalized_collection}", json_data=payload_data)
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
                data=self._as_dict(payload),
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
            json_data={"_status": "published"},
        )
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
        payload = await self._payload_request(
            "PATCH",
            f"/api/{normalized_collection}/{doc_id}",
            json_data={**data, "_status": data.get("_status", "draft")},
        )
        audit = await self.audit_repo.create(
            user_id=self._resolve_audit_user_id(),
            action="backoffice.content.rollback",
            resource_type=f"payload.{normalized_collection}",
            resource_id=doc_id,
            detail={"collection": normalized_collection},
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

        timeout = httpx.Timeout(20.0, connect=5.0)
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

        timeout = httpx.Timeout(20.0, connect=5.0)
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
    def _resolve_admin_role(raw_role: str | None) -> BackofficeRole:
        normalized = (raw_role or "").strip().lower()
        if normalized == "owner":
            return "owner"
        if normalized == "analyst":
            return "analyst"
        if normalized == "editor":
            return "editor"
        return resolve_backoffice_role(raw_role)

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
