"""后台独立认证 schema。"""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, EmailStr, Field

from app.schemas.backoffice import BackofficeRole


class AdminLoginRequest(BaseModel):
    """后台登录请求。"""

    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class AdminRefreshTokenRequest(BaseModel):
    """后台刷新令牌请求。"""

    refresh_token: str = Field(min_length=32)
    device_id: str = Field(min_length=1, max_length=128)


class AdminLogoutRequest(BaseModel):
    """后台退出请求。"""

    refresh_token: str = Field(min_length=32)


class AdminProfileDTO(BaseModel):
    """后台账号资料。"""

    id: str
    email: EmailStr
    name: str
    role: BackofficeRole
    is_active: bool
    linked_user_id: str | None
    last_login_at: datetime | None
    created_at: datetime


class AdminSessionDTO(BaseModel):
    """后台会话响应。"""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    profile: AdminProfileDTO


class AdminSessionStateResponse(BaseModel):
    """后台会话查询响应。"""

    profile: AdminProfileDTO
