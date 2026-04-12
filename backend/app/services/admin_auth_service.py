"""后台独立认证服务。"""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.i18n import DEFAULT_LOCALE, Locale, translate_message
from app.core.security import (
    admin_refresh_token_expire_at,
    create_admin_access_token,
    create_refresh_token,
    hash_refresh_token,
    verify_password,
)
from app.models import AdminUser
from app.repositories import AdminSessionRepository, AdminUserRepository, AuditRepository, UserRepository
from app.schemas.admin_auth import AdminProfileDTO
from app.schemas.backoffice import BackofficeRole


def _resolve_role_from_workspace_role(raw_cms_role: str | None) -> BackofficeRole:
    """把历史前台用户角色映射为后台 RBAC 角色。"""

    normalized = (raw_cms_role or "").strip().lower()
    if normalized in {"owner", "admin"}:
        return "owner"
    if normalized in {"analyst", "seo"}:
        return "analyst"
    return "editor"


class AdminAuthService:
    """后台账号登录、刷新、退出与会话查询。"""

    def __init__(self, session: AsyncSession, *, locale: Locale = DEFAULT_LOCALE):
        self.session = session
        self.locale = locale
        self.admin_user_repo = AdminUserRepository(session)
        self.admin_session_repo = AdminSessionRepository(session)
        self.workspace_user_repo = UserRepository(session)
        self.audit_repo = AuditRepository(session)

    async def login(
        self,
        *,
        email: str,
        password: str,
        device_id: str,
        user_agent: str | None,
        ip_address: str | None,
    ) -> tuple[str, str, AdminProfileDTO]:
        normalized_email = email.strip().lower()
        admin_user = await self.admin_user_repo.get_by_email(normalized_email)

        if admin_user is None:
            admin_user = await self._try_bootstrap_from_workspace_user(
                email=normalized_email,
                password=password,
            )

        if admin_user is None or not verify_password(password, admin_user.password_hash):
            await self.audit_repo.create(
                user_id=None,
                action="admin_auth.login_failed",
                resource_type="admin_user",
                resource_id=admin_user.id if admin_user is not None else None,
                detail={"email": normalized_email},
            )
            await self.session.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=translate_message("invalid_credentials", locale=self.locale),
            )

        if not admin_user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="admin account is disabled")

        access_token, refresh_token = await self._issue_tokens(
            admin_user=admin_user,
            device_id=device_id,
            user_agent=user_agent,
            ip_address=ip_address,
        )
        await self.admin_user_repo.touch_login(admin_user)

        # 若后台账号绑定了前台用户, 同步记录最后一次后台登录时间, 保留历史可观测性。
        if admin_user.linked_user_id:
            linked_user = await self.workspace_user_repo.get_by_id(admin_user.linked_user_id)
            if linked_user is not None:
                await self.workspace_user_repo.touch_backoffice_login(linked_user)

        await self.audit_repo.create(
            user_id=admin_user.linked_user_id,
            action="admin_auth.login_success",
            resource_type="admin_user",
            resource_id=admin_user.id,
            detail={"email": admin_user.email, "device_id": device_id},
        )
        await self.session.commit()

        return access_token, refresh_token, self._to_profile(admin_user)

    async def refresh(
        self,
        *,
        refresh_token: str,
        device_id: str,
        user_agent: str | None,
        ip_address: str | None,
    ) -> tuple[str, str, AdminProfileDTO]:
        token_hash = hash_refresh_token(refresh_token)
        session_row = await self.admin_session_repo.get_by_refresh_token_hash(token_hash)
        if session_row is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="invalid refresh token")
        if session_row.revoked_at is not None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="refresh token has been revoked")
        expires_at = session_row.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=UTC)
        if expires_at <= datetime.now(tz=UTC):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="refresh token has expired")

        admin_user = await self.admin_user_repo.get_by_id(session_row.admin_user_id)
        if admin_user is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="admin user not found")
        if not admin_user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="admin account is disabled")

        await self.admin_session_repo.revoke(session_row)
        access_token, next_refresh_token = await self._issue_tokens(
            admin_user=admin_user,
            device_id=device_id,
            user_agent=user_agent,
            ip_address=ip_address,
        )
        await self.audit_repo.create(
            user_id=admin_user.linked_user_id,
            action="admin_auth.refresh_rotated",
            resource_type="admin_session",
            resource_id=session_row.id,
            detail={"device_id": device_id},
        )
        await self.session.commit()
        return access_token, next_refresh_token, self._to_profile(admin_user)

    async def logout(self, *, refresh_token: str, admin_user: AdminUser) -> None:
        token_hash = hash_refresh_token(refresh_token)
        session_row = await self.admin_session_repo.get_by_refresh_token_hash(token_hash)
        if (
            session_row is not None
            and session_row.admin_user_id == admin_user.id
            and session_row.revoked_at is None
        ):
            await self.admin_session_repo.revoke(session_row)
            await self.audit_repo.create(
                user_id=admin_user.linked_user_id,
                action="admin_auth.logout",
                resource_type="admin_session",
                resource_id=session_row.id,
                detail={"device_id": session_row.device_id},
            )
            await self.session.commit()

    async def get_session_profile(self, *, admin_user: AdminUser) -> AdminProfileDTO:
        return self._to_profile(admin_user)

    async def _issue_tokens(
        self,
        *,
        admin_user: AdminUser,
        device_id: str,
        user_agent: str | None,
        ip_address: str | None,
    ) -> tuple[str, str]:
        access_token = create_admin_access_token(admin_user.id)
        refresh_token = create_refresh_token()
        await self.admin_session_repo.create(
            admin_user_id=admin_user.id,
            refresh_token_hash=hash_refresh_token(refresh_token),
            device_id=device_id,
            user_agent=user_agent,
            ip_address=ip_address,
            expires_at=admin_refresh_token_expire_at(),
        )
        return access_token, refresh_token

    async def _try_bootstrap_from_workspace_user(self, *, email: str, password: str) -> AdminUser | None:
        """兜底迁移: 首次后台登录时, 可把符合条件的前台账号自动转为后台独立账号。"""

        workspace_user = await self.workspace_user_repo.get_by_email(email)
        if workspace_user is None:
            return None
        if not workspace_user.backoffice_enabled:
            return None
        if not verify_password(password, workspace_user.password_hash):
            return None

        role = _resolve_role_from_workspace_role(workspace_user.cms_role)
        return await self.admin_user_repo.create(
            email=workspace_user.email,
            name=workspace_user.name,
            password_hash=workspace_user.password_hash,
            role=role,
            is_active=True,
            linked_user_id=workspace_user.id,
        )

    @staticmethod
    def _to_profile(admin_user: AdminUser) -> AdminProfileDTO:
        if admin_user.role == "owner":
            role: BackofficeRole = "owner"
        elif admin_user.role == "analyst":
            role = "analyst"
        elif admin_user.role == "editor":
            role = "editor"
        else:
            role = _resolve_role_from_workspace_role(admin_user.role)
        return AdminProfileDTO(
            id=admin_user.id,
            email=admin_user.email,
            name=admin_user.name,
            role=role,
            is_active=admin_user.is_active,
            linked_user_id=admin_user.linked_user_id,
            last_login_at=admin_user.last_login_at,
            created_at=admin_user.created_at,
        )
