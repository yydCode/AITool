"""CMS 统一后台桥接服务。"""

from __future__ import annotations

import base64
import hmac
import json
from datetime import UTC, datetime, timedelta
from hashlib import sha256

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import User
from app.repositories import AuditRepository, UserRepository
from app.schemas.cms import CmsSsoBridgeResponse

_ALLOWED_ROLES = {"admin", "editor", "seo"}


class CmsService:
    """负责业务域登录态到 CMS 后台的 SSO bridge。"""

    def __init__(self, session: AsyncSession):
        self.session = session
        self.user_repo = UserRepository(session)
        self.audit_repo = AuditRepository(session)

    async def create_sso_bridge(self, *, user: User) -> CmsSsoBridgeResponse:
        if not user.backoffice_enabled:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="backoffice access is disabled")

        payload_base_url = (settings.PAYLOAD_PUBLIC_SERVER_URL or "").rstrip("/")
        bridge_secret = (settings.PAYLOAD_ADMIN_SSO_BRIDGE_SECRET or "").strip()
        if not payload_base_url or not bridge_secret:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="cms sso bridge is not configured",
            )

        role = user.cms_role if user.cms_role in _ALLOWED_ROLES else "editor"
        expires_at = int((datetime.now(tz=UTC) + timedelta(minutes=10)).timestamp())

        token_payload = {
            "sub": user.id,
            "email": user.email,
            "name": user.name,
            "role": role,
            "exp": expires_at,
        }

        token = self._sign_bridge_token(token_payload, bridge_secret)
        await self.user_repo.touch_backoffice_login(user)
        await self.audit_repo.create(
            user_id=user.id,
            action="cms.sso_bridge_created",
            resource_type="cms.session",
            resource_id=user.id,
            detail={"role": role},
        )
        await self.session.commit()

        return CmsSsoBridgeResponse(
            studio_url=f"{payload_base_url}/admin?token={token}",
            expires_at=expires_at,
            role=role,
        )

    @staticmethod
    def _sign_bridge_token(payload: dict[str, object], secret: str) -> str:
        """
        生成 CMS 可校验的桥接 token。

        token 结构: `base64url(payload).hex(hmac)`。
        该结构和 `payload-cms/src/auth.js` 保持一致, 避免跨服务协议漂移。
        """
        payload_json = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        payload_encoded = base64.urlsafe_b64encode(payload_json.encode("utf-8")).decode("utf-8").rstrip("=")
        signature = hmac.new(secret.encode("utf-8"), payload_encoded.encode("utf-8"), sha256).hexdigest()
        return f"{payload_encoded}.{signature}"
