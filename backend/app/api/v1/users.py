"""用户 API。"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db_session
from app.models import User
from app.repositories import UsageRepository
from app.schemas.user import UsageListResponse, UsageRecordResponse, UserResponse

router = APIRouter(prefix="/api/v1/users", tags=["users"])


@router.get("/me", response_model=UserResponse)
async def current_user_info(user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        credits=user.credits,
        plan=user.plan,
        created_at=user.created_at,
    )


@router.get("/me/usage", response_model=UsageListResponse)
async def current_user_usage(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> UsageListResponse:
    repo = UsageRepository(session)
    rows = await repo.list_by_user(user.id, limit=limit, offset=offset)
    total = await repo.count_by_user(user.id)

    items = [
        UsageRecordResponse(
            id=row.id,
            tool_slug=row.tool.slug,
            provider=row.provider,
            model=row.model,
            input_tokens=row.input_tokens,
            output_tokens=row.output_tokens,
            image_count=row.image_count,
            resolution=row.resolution,
            routing_mode=row.routing_mode,
            cost=row.cost,
            latency_ms=row.latency_ms,
            status=row.status,
            request_id=row.request_id,
            created_at=row.created_at,
        )
        for row in rows
    ]
    return UsageListResponse(items=items, total=total)
