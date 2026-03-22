"""临时公开资源服务."""

from __future__ import annotations

import base64
import binascii
import mimetypes
from dataclasses import replace
from pathlib import Path, PurePosixPath
from time import time
from urllib.parse import unquote_to_bytes, urlparse
from uuid import uuid4

import structlog

from app.config import settings
from app.services.providers.models import ExecutionAsset, ProviderExecutionError

logger = structlog.get_logger()

_BACKEND_DIR = Path(__file__).resolve().parents[2]
_PUBLIC_ASSET_ROUTE_PREFIX = "/api/v1/public-assets"
_DATA_URL_MARKER = "data:"


class PublicAssetService:
    """将本地上传资源转换为可被外部模型访问的临时公开 URL."""

    def __init__(self) -> None:
        configured_dir = Path(settings.PUBLIC_ASSET_DIR)
        self.storage_dir = configured_dir if configured_dir.is_absolute() else (_BACKEND_DIR / configured_dir)
        self.ttl_seconds = settings.PUBLIC_ASSET_TTL_SECONDS
        self.public_base_url = settings.PUBLIC_ASSET_BASE_URL.rstrip("/") if settings.PUBLIC_ASSET_BASE_URL else None

    def ensure_public_asset(self, *, asset: ExecutionAsset, request_base_url: str | None) -> ExecutionAsset:
        """必要时把 data URL 落地为临时文件并生成公开 URL."""
        if _is_http_url(asset.url):
            return asset

        if not asset.url.startswith(_DATA_URL_MARKER):
            raise ProviderExecutionError("asset url must be a public http(s) URL or a data URL")

        public_base_url = self.resolve_public_base_url(request_base_url)
        if public_base_url is None:
            logger.info(
                "public_asset_passthrough_data_url",
                reason="no_public_base_url",
            )
            return asset

        if not self.can_externalize_data_url(request_base_url):
            logger.info(
                "public_asset_passthrough_data_url",
                reason="local_base_url",
                public_base_url=public_base_url,
            )
            return asset

        filename, detected_mime_type, size_bytes = self._persist_data_url(
            data_url=asset.url,
            suggested_filename=asset.filename,
            mime_type=asset.mime_type,
        )
        public_url = f"{public_base_url}{_PUBLIC_ASSET_ROUTE_PREFIX}/{filename}"
        logger.info(
            "public_asset_persisted",
            filename=filename,
            public_url=public_url,
            size_bytes=size_bytes,
        )
        return replace(
            asset,
            url=public_url,
            mime_type=asset.mime_type or detected_mime_type,
            size_bytes=asset.size_bytes or size_bytes,
            filename=asset.filename or filename,
        )

    def resolve_public_base_url(self, request_base_url: str | None) -> str | None:
        return self.public_base_url or _normalize_public_base_url(request_base_url)

    def can_externalize_data_url(self, request_base_url: str | None) -> bool:
        public_base_url = self.resolve_public_base_url(request_base_url)
        if public_base_url is None:
            return False
        return not _is_local_base_url(public_base_url)

    def get_asset_path(self, asset_name: str) -> Path | None:
        """解析临时资源路径, 并过滤非法路径与过期文件."""
        if PurePosixPath(asset_name).name != asset_name:
            return None

        asset_path = self.storage_dir / asset_name
        if not asset_path.is_file():
            return None

        if self._is_expired(asset_path):
            asset_path.unlink(missing_ok=True)
            return None

        return asset_path

    def guess_media_type(self, asset_name: str) -> str:
        return mimetypes.guess_type(asset_name)[0] or "application/octet-stream"

    def _persist_data_url(
        self,
        *,
        data_url: str,
        suggested_filename: str | None,
        mime_type: str | None,
    ) -> tuple[str, str, int]:
        detected_mime_type, payload = _decode_data_url(data_url)
        asset_mime_type = mime_type or detected_mime_type
        suffix = _pick_suffix(asset_mime_type=asset_mime_type, suggested_filename=suggested_filename)

        self.storage_dir.mkdir(parents=True, exist_ok=True)
        self._cleanup_expired_assets()

        filename = f"{uuid4().hex}{suffix}"
        asset_path = self.storage_dir / filename
        asset_path.write_bytes(payload)
        return filename, asset_mime_type, len(payload)

    def _cleanup_expired_assets(self) -> None:
        if not self.storage_dir.exists():
            return

        for path in self.storage_dir.iterdir():
            if path.is_file() and self._is_expired(path):
                path.unlink(missing_ok=True)

    def _is_expired(self, asset_path: Path) -> bool:
        return (time() - asset_path.stat().st_mtime) > self.ttl_seconds


def _decode_data_url(value: str) -> tuple[str, bytes]:
    if "," not in value:
        raise ProviderExecutionError("data URL is malformed")

    header, encoded = value.split(",", 1)
    mime_type = "application/octet-stream"
    if header.startswith("data:"):
        mime_type = header[5:].split(";", 1)[0] or mime_type

    if ";base64" in header:
        try:
            return mime_type, base64.b64decode(encoded, validate=True)
        except binascii.Error as exc:
            raise ProviderExecutionError("data URL base64 payload is invalid") from exc

    return mime_type, unquote_to_bytes(encoded)


def _pick_suffix(*, asset_mime_type: str, suggested_filename: str | None) -> str:
    if suggested_filename:
        suffix = Path(suggested_filename).suffix
        if suffix:
            return suffix

    guessed_suffix = mimetypes.guess_extension(asset_mime_type, strict=False)
    if guessed_suffix:
        return ".jpg" if guessed_suffix == ".jpe" else guessed_suffix
    return ".bin"


def _normalize_public_base_url(value: str | None) -> str | None:
    if value is None:
        return None
    return value.rstrip("/")


def _is_local_base_url(value: str) -> bool:
    hostname = urlparse(value).hostname
    if hostname is None:
        return True
    return hostname in {"localhost", "127.0.0.1", "0.0.0.0", "::1", "testserver"}


def _is_http_url(value: str) -> bool:
    return value.startswith("http://") or value.startswith("https://")
