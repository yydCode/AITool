"""认证 API。"""

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db_session
from app.core.i18n import get_request_locale_from_state
from app.models import User
from app.schemas.user import (
    AuthResponse,
    LoginRequest,
    LogoutRequest,
    RefreshTokenRequest,
    RegisterRequest,
)
from app.services import AuthService

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def _resolve_device_id(request: Request) -> str:
    """优先读取请求头设备标识, 缺失时回退到固定匿名设备。"""
    return request.headers.get("x-device-id", "browser-default")


@router.post("/register", response_model=AuthResponse)
async def register(
    payload: RegisterRequest,
    request: Request,
    session: AsyncSession = Depends(get_db_session),
) -> AuthResponse:
    service = AuthService(session, locale=get_request_locale_from_state(getattr(request.state, "locale", None)))
    access_token, refresh_token, user = await service.register(
        email=payload.email,
        name=payload.name,
        password=payload.password,
        device_id=_resolve_device_id(request),
        user_agent=request.headers.get("user-agent"),
        ip_address=request.client.host if request.client is not None else None,
    )
    return AuthResponse(access_token=access_token, refresh_token=refresh_token, user=user)


@router.post("/login", response_model=AuthResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    session: AsyncSession = Depends(get_db_session),
) -> AuthResponse:
    service = AuthService(session, locale=get_request_locale_from_state(getattr(request.state, "locale", None)))
    access_token, refresh_token, user = await service.login(
        email=payload.email,
        password=payload.password,
        device_id=_resolve_device_id(request),
        user_agent=request.headers.get("user-agent"),
        ip_address=request.client.host if request.client is not None else None,
    )
    return AuthResponse(access_token=access_token, refresh_token=refresh_token, user=user)


@router.post("/refresh", response_model=AuthResponse)
async def refresh(
    payload: RefreshTokenRequest,
    request: Request,
    session: AsyncSession = Depends(get_db_session),
) -> AuthResponse:
    service = AuthService(session, locale=get_request_locale_from_state(getattr(request.state, "locale", None)))
    access_token, refresh_token, user = await service.refresh(
        refresh_token=payload.refresh_token,
        device_id=payload.device_id,
        user_agent=request.headers.get("user-agent"),
        ip_address=request.client.host if request.client is not None else None,
    )
    return AuthResponse(access_token=access_token, refresh_token=refresh_token, user=user)


@router.post("/logout")
async def logout(
    payload: LogoutRequest,
    request: Request,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> dict[str, bool]:
    service = AuthService(session, locale=get_request_locale_from_state(getattr(request.state, "locale", None)))
    await service.logout(refresh_token=payload.refresh_token, user=user)
    return {"ok": True}
