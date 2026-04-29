"""工具 API。"""

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db_session
from app.core.i18n import get_request_locale_from_state
from app.models import User
from app.schemas.tool import ToolDetail, ToolExecuteRequest, ToolSummary
from app.services import CatalogService, ExecutionService

router = APIRouter(prefix="/api/v1/tools", tags=["tools"])


@router.get("", response_model=list[ToolSummary])
async def list_tools(request: Request, session: AsyncSession = Depends(get_db_session)) -> list[ToolSummary]:
    service = CatalogService(
        session,
        locale=get_request_locale_from_state(getattr(request.state, "locale", None)),
    )
    return await service.list_public_tools()


@router.get("/{slug}", response_model=ToolDetail)
async def get_tool_detail(
    slug: str,
    request: Request,
    session: AsyncSession = Depends(get_db_session),
) -> ToolDetail:
    service = CatalogService(
        session,
        locale=get_request_locale_from_state(getattr(request.state, "locale", None)),
    )
    return await service.get_public_tool_detail(slug)


@router.post("/{slug}/execute")
async def execute_tool(
    slug: str,
    payload: ToolExecuteRequest,
    request: Request,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> StreamingResponse:
    request_id = getattr(request.state, "request_id", "missing-request-id")
    service = ExecutionService(
        session,
        locale=get_request_locale_from_state(getattr(request.state, "locale", None)),
    )
    stream = service.execute_tool_stream(
        user=user,
        tool_slug=slug,
        payload=payload,
        request_id=request_id,
        request_base_url=_request_base_url(request),
    )
    return StreamingResponse(stream, media_type="text/event-stream")


def _request_base_url(request: Request) -> str:
    forwarded_proto = request.headers.get("x-forwarded-proto")
    forwarded_host = request.headers.get("x-forwarded-host")
    if forwarded_proto and forwarded_host:
        return f"{forwarded_proto}://{forwarded_host}".rstrip("/")

    return str(request.base_url).rstrip("/")
