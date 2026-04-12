"""API 依赖。"""

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db_session
from app.core.i18n import MessageKey, get_request_locale_from_state, translate_message
from app.core.security import InvalidTokenError, decode_access_token, decode_admin_access_token
from app.models import AdminUser, User
from app.repositories import AdminUserRepository, UserRepository

bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    session: AsyncSession = Depends(get_db_session),
) -> User:
    """解析 Bearer Token 并返回当前用户。"""
    locale = get_request_locale_from_state(getattr(request.state, "locale", None))
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=translate_message("missing_bearer_token", locale=locale),
        )

    try:
        user_id = decode_access_token(credentials.credentials)
    except InvalidTokenError as exc:
        message_key: MessageKey = (
            "missing_token_subject" if str(exc) == "missing subject" else "invalid_token"
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=translate_message(message_key, locale=locale),
        ) from exc

    user = await UserRepository(session).get_by_id(user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=translate_message("user_not_found", locale=locale),
        )

    return user


async def get_current_admin_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    session: AsyncSession = Depends(get_db_session),
) -> AdminUser:
    """解析后台独立 Bearer Token 并返回当前后台账号。"""

    locale = get_request_locale_from_state(getattr(request.state, "locale", None))
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=translate_message("missing_bearer_token", locale=locale),
        )

    try:
        admin_user_id = decode_admin_access_token(credentials.credentials)
    except InvalidTokenError as exc:
        message_key: MessageKey = (
            "missing_token_subject" if str(exc) == "missing subject" else "invalid_token"
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=translate_message(message_key, locale=locale),
        ) from exc

    admin_user = await AdminUserRepository(session).get_by_id(admin_user_id)
    if admin_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=translate_message("user_not_found", locale=locale),
        )
    if not admin_user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="admin account is disabled")

    return admin_user
