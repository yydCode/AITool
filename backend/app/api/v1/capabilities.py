"""公开能力组 API。"""

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db_session
from app.core.i18n import get_request_locale_from_state
from app.schemas.capability import CapabilityDetail, CapabilitySummary
from app.services.capability_service import CapabilityService

router = APIRouter(prefix="/api/v1/capabilities", tags=["capabilities"])


@router.get("", response_model=list[CapabilitySummary])
async def list_capabilities(
    request: Request,
    session: AsyncSession = Depends(get_db_session),
) -> list[CapabilitySummary]:
    service = CapabilityService(
        session,
        locale=get_request_locale_from_state(getattr(request.state, "locale", None)),
    )
    return await service.list_public_capabilities()


@router.get("/{slug}", response_model=CapabilityDetail)
async def get_capability_detail(
    slug: str,
    request: Request,
    session: AsyncSession = Depends(get_db_session),
) -> CapabilityDetail:
    service = CapabilityService(
        session,
        locale=get_request_locale_from_state(getattr(request.state, "locale", None)),
    )
    return await service.get_public_capability_detail(slug)
