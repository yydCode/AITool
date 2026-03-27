"""临时公开资源 API."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request, status
from fastapi.responses import FileResponse

from app.core.i18n import get_request_locale_from_state, translate_message
from app.services.public_asset_service import PublicAssetService

router = APIRouter(prefix="/api/v1/public-assets", tags=["public-assets"])


@router.get("/{asset_name}")
@router.head("/{asset_name}")
async def get_public_asset(asset_name: str, request: Request) -> FileResponse:
    locale = get_request_locale_from_state(getattr(request.state, "locale", None))
    service = PublicAssetService()
    asset_path = service.get_asset_path(asset_name)
    if asset_path is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=translate_message("asset_not_found", locale=locale),
        )

    return FileResponse(
        asset_path,
        media_type=service.guess_media_type(asset_name),
        headers={
            # 这些资源是给外部模型服务临时回拉的机器可读文件,
            # 不需要 `attachment` 下载语义, 直接暴露标准缓存头更友好。
            "Cache-Control": f"public, max-age={service.ttl_seconds}",
        },
    )
