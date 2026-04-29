"""公开任务 API。"""

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db_session
from app.core.i18n import get_request_locale_from_state
from app.models import User
from app.schemas.job import JobCreateRequest, JobCreateResponse, JobDetailResponse
from app.services.job_service import JobService

router = APIRouter(prefix="/api/v1/jobs", tags=["jobs"])


@router.post("", response_model=JobCreateResponse)
async def create_job(
    payload: JobCreateRequest,
    request: Request,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> JobCreateResponse:
    service = JobService(
        session,
        locale=get_request_locale_from_state(getattr(request.state, "locale", None)),
    )
    return await service.create_job(
        user=user,
        payload=payload,
        request_id=getattr(request.state, "request_id", "missing-request-id"),
    )


@router.get("/{job_id}", response_model=JobDetailResponse)
async def get_job_detail(
    job_id: str,
    request: Request,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> JobDetailResponse:
    service = JobService(
        session,
        locale=get_request_locale_from_state(getattr(request.state, "locale", None)),
    )
    return await service.get_job_detail(user=user, job_id=job_id)


@router.get("/{job_id}/events")
async def stream_job_events(
    job_id: str,
    request: Request,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> StreamingResponse:
    service = JobService(
        session,
        locale=get_request_locale_from_state(getattr(request.state, "locale", None)),
    )
    stream = service.stream_job_events(user=user, job_id=job_id)
    return StreamingResponse(stream, media_type="text/event-stream")
