"""用户 API。"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db_session
from app.models import User
from app.schemas.user import (
    UsageListResponse,
    UserResponse,
    UserSessionListResponse,
    UserSessionResponse,
)
from app.services import AuthService, HistoryService

router = APIRouter(prefix="/api/v1/users", tags=["users"])


@router.get("/me", response_model=UserResponse)
async def current_user_info(user: User = Depends(get_current_user)) -> UserResponse:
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


@router.get("/me/usage", response_model=UsageListResponse)
async def current_user_usage(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> UsageListResponse:
    service = HistoryService(session)
    return await service.list_user_history(user=user, limit=limit, offset=offset)


@router.get("/me/history", response_model=UsageListResponse)
async def current_user_history(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> UsageListResponse:
    service = HistoryService(session)
    return await service.list_user_history(user=user, limit=limit, offset=offset)


@router.get("/me/sessions", response_model=UserSessionListResponse)
async def current_user_sessions(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> UserSessionListResponse:
    service = AuthService(session)
    rows = await service.list_active_sessions(user=user)
    return UserSessionListResponse(
        items=[
            UserSessionResponse(
                id=row.id,
                device_id=row.device_id,
                user_agent=row.user_agent,
                ip_address=row.ip_address,
                created_at=row.created_at,
                expires_at=row.expires_at,
            )
            for row in rows
        ]
    )


@router.delete("/me/sessions/{session_id}")
async def revoke_user_session(
    session_id: str,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> dict[str, bool]:
    service = AuthService(session)
    await service.revoke_session(user=user, session_id=session_id)
    return {"ok": True}
