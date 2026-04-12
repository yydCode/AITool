"""后台独立认证 API。"""

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_admin_user
from app.core.database import get_db_session
from app.core.i18n import get_request_locale_from_state
from app.models import AdminUser
from app.schemas.admin_auth import (
    AdminLoginRequest,
    AdminLogoutRequest,
    AdminRefreshTokenRequest,
    AdminSessionDTO,
    AdminSessionStateResponse,
)
from app.services.admin_auth_service import AdminAuthService

router = APIRouter(prefix="/api/v1/admin-auth", tags=["admin-auth"])


def _resolve_device_id(request: Request) -> str:
    """优先读取请求头设备标识, 缺失时回退到固定匿名设备。"""

    return request.headers.get("x-device-id", "admin-browser-default")


@router.post("/login", response_model=AdminSessionDTO)
async def login(
    payload: AdminLoginRequest,
    request: Request,
    session: AsyncSession = Depends(get_db_session),
) -> AdminSessionDTO:
    service = AdminAuthService(session, locale=get_request_locale_from_state(getattr(request.state, "locale", None)))
    access_token, refresh_token, profile = await service.login(
        email=payload.email,
        password=payload.password,
        device_id=_resolve_device_id(request),
        user_agent=request.headers.get("user-agent"),
        ip_address=request.client.host if request.client is not None else None,
    )
    return AdminSessionDTO(access_token=access_token, refresh_token=refresh_token, profile=profile)


@router.post("/refresh", response_model=AdminSessionDTO)
async def refresh(
    payload: AdminRefreshTokenRequest,
    request: Request,
    session: AsyncSession = Depends(get_db_session),
) -> AdminSessionDTO:
    service = AdminAuthService(session, locale=get_request_locale_from_state(getattr(request.state, "locale", None)))
    access_token, refresh_token, profile = await service.refresh(
        refresh_token=payload.refresh_token,
        device_id=payload.device_id,
        user_agent=request.headers.get("user-agent"),
        ip_address=request.client.host if request.client is not None else None,
    )
    return AdminSessionDTO(access_token=access_token, refresh_token=refresh_token, profile=profile)


@router.post("/logout")
async def logout(
    payload: AdminLogoutRequest,
    request: Request,
    admin_user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> dict[str, bool]:
    service = AdminAuthService(session, locale=get_request_locale_from_state(getattr(request.state, "locale", None)))
    await service.logout(refresh_token=payload.refresh_token, admin_user=admin_user)
    return {"ok": True}


@router.get("/session", response_model=AdminSessionStateResponse)
async def get_session(
    admin_user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> AdminSessionStateResponse:
    profile = await AdminAuthService(session).get_session_profile(admin_user=admin_user)
    return AdminSessionStateResponse(profile=profile)
