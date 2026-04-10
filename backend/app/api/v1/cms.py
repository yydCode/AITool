"""CMS 管理端桥接 API。"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db_session
from app.models import User
from app.schemas.cms import CmsSsoBridgeResponse
from app.services.cms_service import CmsService

router = APIRouter(prefix="/api/v1/cms", tags=["cms"])


@router.post("/sso/bridge", response_model=CmsSsoBridgeResponse)
async def create_cms_sso_bridge(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> CmsSsoBridgeResponse:
    """业务 JWT 换取 CMS 可消费的短时桥接 token。"""
    return await CmsService(session).create_sso_bridge(user=user)
