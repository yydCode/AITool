"""用户相关 schema。"""

from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    name: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserResponse(BaseModel):
    id: str
    email: EmailStr
    name: str
    credits: int
    plan: str
    cms_role: str
    backoffice_enabled: bool
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse


class UsageRecordResponse(BaseModel):
    id: str
    tool_slug: str | None = None
    capability_slug: str | None = None
    provider: str
    model: str
    input_tokens: int
    output_tokens: int
    image_count: int
    resolution: str | None
    routing_mode: str
    cost: float
    latency_ms: int
    status: str
    request_id: str
    created_at: datetime


class UsageListResponse(BaseModel):
    items: list[UsageRecordResponse]
    total: int


class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(min_length=32)
    device_id: str = Field(min_length=1, max_length=128)


class LogoutRequest(BaseModel):
    refresh_token: str = Field(min_length=32)


class UserSessionResponse(BaseModel):
    id: str
    device_id: str
    user_agent: str | None
    ip_address: str | None
    created_at: datetime
    expires_at: datetime


class UserSessionListResponse(BaseModel):
    items: list[UserSessionResponse]
