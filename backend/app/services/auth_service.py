"""认证服务。"""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.i18n import DEFAULT_LOCALE, Locale, translate_message
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    hash_refresh_token,
    refresh_token_expire_at,
    verify_password,
)
from app.models import User, UserSession
from app.repositories import AuditRepository, SessionRepository, UserRepository
from app.schemas.user import UserResponse


class AuthService:
    """注册、登录、刷新与设备会话管理。"""

    def __init__(self, session: AsyncSession, *, locale: Locale = DEFAULT_LOCALE):
        self.session = session
        self.locale = locale
        self.user_repo = UserRepository(session)
        self.session_repo = SessionRepository(session)
        self.audit_repo = AuditRepository(session)

    async def register(
        self,
        *,
        email: str,
        name: str,
        password: str,
        device_id: str,
        user_agent: str | None,
        ip_address: str | None,
    ) -> tuple[str, str, UserResponse]:
        existing = await self.user_repo.get_by_email(email)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=translate_message("email_already_exists", locale=self.locale),
            )

        user = await self.user_repo.create(
            email=email,
            name=name,
            password_hash=hash_password(password),
            credits=settings.DEFAULT_USER_CREDITS,
            plan="free",
            cms_role="editor",
            backoffice_enabled=True,
        )
        access_token, refresh_token = await self._issue_tokens(
            user=user,
            device_id=device_id,
            user_agent=user_agent,
            ip_address=ip_address,
        )

        await self.audit_repo.create(
            user_id=user.id,
            action="auth.register",
            resource_type="user",
            resource_id=user.id,
            detail={"email": user.email, "device_id": device_id},
        )
        await self.session.commit()

        return access_token, refresh_token, self._to_user_response(user)

    async def login(
        self,
        *,
        email: str,
        password: str,
        device_id: str,
        user_agent: str | None,
        ip_address: str | None,
    ) -> tuple[str, str, UserResponse]:
        user = await self.user_repo.get_by_email(email)
        if user is None or not verify_password(password, user.password_hash):
            await self.audit_repo.create(
                user_id=user.id if user is not None else None,
                action="auth.login_failed",
                resource_type="user",
                resource_id=user.id if user is not None else None,
                detail={"email": email},
            )
            await self.session.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=translate_message("invalid_credentials", locale=self.locale),
            )

        access_token, refresh_token = await self._issue_tokens(
            user=user,
            device_id=device_id,
            user_agent=user_agent,
            ip_address=ip_address,
        )

        await self.audit_repo.create(
            user_id=user.id,
            action="auth.login_success",
            resource_type="user",
            resource_id=user.id,
            detail={"email": user.email, "device_id": device_id},
        )
        await self.session.commit()
        return access_token, refresh_token, self._to_user_response(user)

    async def refresh(
        self,
        *,
        refresh_token: str,
        device_id: str,
        user_agent: str | None,
        ip_address: str | None,
    ) -> tuple[str, str, UserResponse]:
        token_hash = hash_refresh_token(refresh_token)
        session_row = await self.session_repo.get_by_refresh_token_hash(token_hash)
        if session_row is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="invalid refresh token")
        if session_row.revoked_at is not None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="refresh token has been revoked")
        if session_row.expires_at <= datetime.now(tz=UTC):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="refresh token has expired")

        user = await self.user_repo.get_by_id(session_row.user_id)
        if user is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="user not found")

        await self.session_repo.revoke(session_row)
        access_token, next_refresh_token = await self._issue_tokens(
            user=user,
            device_id=device_id,
            user_agent=user_agent,
            ip_address=ip_address,
        )
        await self.audit_repo.create(
            user_id=user.id,
            action="auth.refresh_rotated",
            resource_type="user_session",
            resource_id=session_row.id,
            detail={"device_id": device_id},
        )
        await self.session.commit()
        return access_token, next_refresh_token, self._to_user_response(user)

    async def logout(self, *, refresh_token: str, user: User) -> None:
        token_hash = hash_refresh_token(refresh_token)
        session_row = await self.session_repo.get_by_refresh_token_hash(token_hash)
        if session_row is not None and session_row.user_id == user.id and session_row.revoked_at is None:
            await self.session_repo.revoke(session_row)
            await self.audit_repo.create(
                user_id=user.id,
                action="auth.logout",
                resource_type="user_session",
                resource_id=session_row.id,
                detail={"device_id": session_row.device_id},
            )
            await self.session.commit()

    async def list_active_sessions(self, *, user: User) -> list[UserSession]:
        return await self.session_repo.list_active_by_user(user.id)

    async def revoke_session(self, *, user: User, session_id: str) -> None:
        sessions = await self.session_repo.list_active_by_user(user.id)
        target = next((item for item in sessions if item.id == session_id), None)
        if target is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="session not found")

        await self.session_repo.revoke(target)
        await self.audit_repo.create(
            user_id=user.id,
            action="auth.session_revoked",
            resource_type="user_session",
            resource_id=target.id,
            detail={"device_id": target.device_id},
        )
        await self.session.commit()

    async def _issue_tokens(
        self,
        *,
        user: User,
        device_id: str,
        user_agent: str | None,
        ip_address: str | None,
    ) -> tuple[str, str]:
        access_token = create_access_token(user.id)
        refresh_token = create_refresh_token()

        await self.session_repo.create(
            user_id=user.id,
            refresh_token_hash=hash_refresh_token(refresh_token),
            device_id=device_id,
            user_agent=user_agent,
            ip_address=ip_address,
            expires_at=refresh_token_expire_at(),
        )
        return access_token, refresh_token

    @staticmethod
    def _to_user_response(user: User) -> UserResponse:
        return UserResponse(
            id=user.id,
            email=user.email,
            name=user.name,
            credits=user.credits,
            plan=user.plan,
            cms_role=user.cms_role,
            backoffice_enabled=user.backoffice_enabled,
            created_at=user.created_at,
        )
