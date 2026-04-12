"""认证与安全工具。"""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.config import settings

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


class InvalidTokenError(Exception):
    """Token 无效。"""


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return pwd_context.verify(password, password_hash)


def create_access_token(subject: str) -> str:
    expire = datetime.now(tz=UTC) + timedelta(minutes=settings.JWT_EXPIRE_MINUTES)
    payload = {"sub": subject, "exp": expire, "scope": "workspace"}
    encoded = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded


def decode_access_token(token: str) -> str:
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except JWTError as exc:
        raise InvalidTokenError("invalid token") from exc

    subject = payload.get("sub")
    if not isinstance(subject, str) or not subject:
        raise InvalidTokenError("missing subject")

    scope = payload.get("scope")
    if scope not in {None, "workspace"}:
        raise InvalidTokenError("invalid token")

    return subject


def create_admin_access_token(subject: str) -> str:
    """生成后台独立账号 access token。"""

    expire = datetime.now(tz=UTC) + timedelta(minutes=settings.ADMIN_JWT_EXPIRE_MINUTES)
    payload = {"sub": subject, "exp": expire, "scope": "admin"}
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_admin_access_token(token: str) -> str:
    """解析后台 access token, 强制校验 scope=admin。"""

    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except JWTError as exc:
        raise InvalidTokenError("invalid token") from exc

    subject = payload.get("sub")
    if not isinstance(subject, str) or not subject:
        raise InvalidTokenError("missing subject")

    if payload.get("scope") != "admin":
        raise InvalidTokenError("invalid token")

    return subject


def create_refresh_token() -> str:
    """生成高熵 refresh token 原文(仅返回一次给客户端)。"""
    return secrets.token_urlsafe(48)


def hash_refresh_token(token: str) -> str:
    """对 refresh token 做不可逆哈希, 数据库仅保存摘要。"""
    return hashlib.sha256(f"{settings.JWT_SECRET_KEY}:{token}".encode()).hexdigest()


def refresh_token_expire_at() -> datetime:
    """统一 refresh token 过期时间口径。"""
    return datetime.now(tz=UTC) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)


def admin_refresh_token_expire_at() -> datetime:
    """后台 refresh token 独立过期口径。"""

    return datetime.now(tz=UTC) + timedelta(days=settings.ADMIN_REFRESH_TOKEN_EXPIRE_DAYS)
