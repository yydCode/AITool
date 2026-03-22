"""应用配置与环境变量."""

from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parents[1]
_REPO_ROOT_DIR = _BACKEND_DIR.parent


class Settings(BaseSettings):
    """应用配置, 从环境变量自动加载."""

    APP_NAME: str = "AI 工具平台 API"
    APP_VERSION: str = "0.2.0"

    # 数据库
    DATABASE_URL: str = "postgresql+asyncpg://user:pass@localhost:5432/toolwebsite"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # LiteLLM
    LITELLM_BASE_URL: str = "http://localhost:4000"
    LITELLM_API_KEY: str = "sk-litellm-master-key"
    DEFAULT_MODEL: str = "gpt-5.4"
    IMAGE_PROMPT_HELPER_MODEL: str | None = "image-helper"

    # 可选: 直连 OpenAI Responses API 兼容端点
    # 例如: https://gmn.chuangzuoli.com/v1/responses
    RESPONSES_API_URL: str | None = None
    RESPONSES_API_KEY: str | None = None

    # 图片供应商
    FAL_API_KEY: str | None = None
    FAL_API_BASE_URL: str = "https://fal.run"
    BYTEDANCE_IMAGE_BASE_URL: str = "https://ark.cn-beijing.volces.com/api/v3"
    BYTEDANCE_IMAGE_API_URL: str | None = None
    BYTEDANCE_IMAGE_API_KEY: str | None = None
    IMAGE_PROVIDER_TIMEOUT_SECONDS: int = 120
    PUBLIC_ASSET_BASE_URL: str | None = None
    PUBLIC_ASSET_DIR: str = ".runtime/public-assets"
    PUBLIC_ASSET_TTL_SECONDS: int = 60 * 60

    # 鉴权
    JWT_SECRET_KEY: str = "change-this-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24

    # 业务策略
    DEFAULT_USER_CREDITS: int = 100
    MIN_EXECUTION_CREDITS: int = 5

    # 环境行为
    AUTO_CREATE_TABLES: bool = True

    # CORS
    CORS_ORIGINS: list[str] = Field(default_factory=lambda: ["http://localhost:3010", "http://localhost:3001"])

    # 日志
    LOG_FORMAT: str = "json"  # "json" 或 "colored"

    model_config = SettingsConfigDict(
        env_file=(
            _REPO_ROOT_DIR / ".env",
            _BACKEND_DIR / ".env",
        ),
        extra="ignore",
    )


settings = Settings()
