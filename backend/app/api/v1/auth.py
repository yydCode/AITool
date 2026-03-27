"""认证 API。"""

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db_session
from app.core.i18n import get_request_locale_from_state
from app.schemas.user import AuthResponse, LoginRequest, RegisterRequest
from app.services import AuthService

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse)
async def register(
    payload: RegisterRequest,
    request: Request,
    session: AsyncSession = Depends(get_db_session),
) -> AuthResponse:
    service = AuthService(session, locale=get_request_locale_from_state(getattr(request.state, "locale", None)))
    return await service.register(email=payload.email, name=payload.name, password=payload.password)


@router.post("/login", response_model=AuthResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    session: AsyncSession = Depends(get_db_session),
) -> AuthResponse:
    service = AuthService(session, locale=get_request_locale_from_state(getattr(request.state, "locale", None)))
    return await service.login(email=payload.email, password=payload.password)
