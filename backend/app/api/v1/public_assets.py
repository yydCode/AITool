"""临时公开资源 API."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import FileResponse

from app.services.public_asset_service import PublicAssetService

router = APIRouter(prefix="/api/v1/public-assets", tags=["public-assets"])


@router.get("/{asset_name}")
async def get_public_asset(asset_name: str) -> FileResponse:
    service = PublicAssetService()
    asset_path = service.get_asset_path(asset_name)
    if asset_path is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="asset not found")

    return FileResponse(
        asset_path,
        media_type=service.guess_media_type(asset_name),
        filename=asset_path.name,
    )
