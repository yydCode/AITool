"""工具 API。"""

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db_session
from app.models import User
from app.schemas.tool import ToolDetail, ToolExecuteRequest, ToolSummary
from app.services import ToolService

router = APIRouter(prefix="/api/v1/tools", tags=["tools"])


@router.get("", response_model=list[ToolSummary])
async def list_tools(session: AsyncSession = Depends(get_db_session)) -> list[ToolSummary]:
    service = ToolService(session)
    return await service.list_tools()


@router.get("/{slug}", response_model=ToolDetail)
async def get_tool_detail(slug: str, session: AsyncSession = Depends(get_db_session)) -> ToolDetail:
    service = ToolService(session)
    return await service.get_tool_detail(slug)


@router.post("/{slug}/execute")
async def execute_tool(
    slug: str,
    payload: ToolExecuteRequest,
    request: Request,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> StreamingResponse:
    request_id = getattr(request.state, "request_id", "missing-request-id")
    service = ToolService(session)
    stream = service.execute_text_generator_stream(
        user=user,
        tool_slug=slug,
        prompt=payload.input.prompt,
        model=payload.model,
        request_id=request_id,
    )
    return StreamingResponse(stream, media_type="text/event-stream")
