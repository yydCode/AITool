"""临时公开资源服务测试。"""

from __future__ import annotations

import base64
import os
from io import BytesIO
from pathlib import Path
from urllib.parse import urlparse

from fastapi.testclient import TestClient
from PIL import Image
from pytest import MonkeyPatch

from app.config import settings
from app.services.providers.models import ExecutionAsset
from app.services.public_asset_image_optimizer import _AGGRESSIVE_TARGET_MAX_BYTES
from app.services.public_asset_service import PublicAssetService


def _noise_png_data_url(*, size: tuple[int, int]) -> tuple[str, int]:
    """生成高熵 PNG, 确保压缩前体积足够大。"""
    width, height = size
    image = Image.frombytes("RGB", (width, height), os.urandom(width * height * 3))
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    payload = buffer.getvalue()
    encoded = base64.b64encode(payload).decode("ascii")
    return f"data:image/png;base64,{encoded}", len(payload)


def test_ensure_public_asset_aggressively_recompresses_large_image(
    monkeypatch: MonkeyPatch,
    tmp_path: Path,
) -> None:
    monkeypatch.setattr(settings, "PUBLIC_ASSET_DIR", str(tmp_path))
    monkeypatch.setattr(settings, "PUBLIC_ASSET_BASE_URL", "https://public.example.com")
    service = PublicAssetService()
    data_url, original_size = _noise_png_data_url(size=(640, 640))

    asset = ExecutionAsset(
        url=data_url,
        role="input",
        mime_type="image/png",
        filename="upload.png",
    )

    public_asset = service.ensure_public_asset_with_profile(
        asset=asset,
        request_base_url="http://103.183.3.74",
        optimization_profile="aggressive",
    )

    asset_name = Path(urlparse(public_asset.url).path).name
    stored_path = service.get_asset_path(asset_name)
    assert stored_path is not None
    stored_size = stored_path.stat().st_size

    assert public_asset.mime_type == "image/jpeg"
    assert public_asset.filename is not None
    assert public_asset.filename.endswith(".jpg")
    assert stored_size < original_size
    assert stored_size <= _AGGRESSIVE_TARGET_MAX_BYTES


def test_public_asset_head_request_returns_machine_friendly_headers(
    client: TestClient,
    monkeypatch: MonkeyPatch,
    tmp_path: Path,
) -> None:
    monkeypatch.setattr(settings, "PUBLIC_ASSET_DIR", str(tmp_path))
    monkeypatch.setattr(settings, "PUBLIC_ASSET_BASE_URL", "https://public.example.com")
    service = PublicAssetService()

    asset = ExecutionAsset(
        url="data:image/png;base64,aGVsbG8=",
        role="input",
        mime_type="image/png",
        filename="sample.png",
    )
    public_asset = service.ensure_public_asset_with_profile(
        asset=asset,
        request_base_url="http://103.183.3.74",
        optimization_profile="balanced",
    )

    head_response = client.head(urlparse(public_asset.url).path)

    assert head_response.status_code == 200
    assert head_response.content == b""
    assert head_response.headers["content-type"].startswith("image/png")
    assert "attachment" not in head_response.headers.get("content-disposition", "").lower()
    assert head_response.headers["cache-control"] == f"public, max-age={service.ttl_seconds}"
