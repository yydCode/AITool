"""认证服务。"""

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.i18n import DEFAULT_LOCALE, Locale, translate_message
from app.core.security import create_access_token, hash_password, verify_password
from app.models import User
from app.repositories import UserRepository
from app.schemas.user import AuthResponse, UserResponse


class AuthService:
    """注册与登录业务。"""

    def __init__(self, session: AsyncSession, *, locale: Locale = DEFAULT_LOCALE):
        self.session = session
        self.locale = locale
        self.user_repo = UserRepository(session)

    async def register(self, *, email: str, name: str, password: str) -> AuthResponse:
        existing = await self.user_repo.get_by_email(email)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=translate_message("email_already_exists", locale=self.locale),
            )

        user = await self.user_repo.create(
            email=email,
            name=name,
            password_hash=hash_password(password),
            credits=settings.DEFAULT_USER_CREDITS,
            plan="free",
        )
        await self.session.commit()

        token = create_access_token(user.id)
        return AuthResponse(access_token=token, user=self._to_user_response(user))

    async def login(self, *, email: str, password: str) -> AuthResponse:
        user = await self.user_repo.get_by_email(email)
        if user is None or not verify_password(password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=translate_message("invalid_credentials", locale=self.locale),
            )

        token = create_access_token(user.id)
        return AuthResponse(access_token=token, user=self._to_user_response(user))

    @staticmethod
    def _to_user_response(user: User) -> UserResponse:
        return UserResponse(
            id=user.id,
            email=user.email,
            name=user.name,
            credits=user.credits,
            plan=user.plan,
            created_at=user.created_at,
        )
