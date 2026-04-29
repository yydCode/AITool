"""应用配置与环境变量."""

import json
from json import JSONDecodeError
from pathlib import Path
from typing import Annotated, Any

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parents[1]
_REPO_ROOT_DIR = _BACKEND_DIR.parent


def _parse_cors_origins(value: Any) -> Any:
    """兼容 JSON 字符串和 compose 去引号后的列表字符串."""

    if not isinstance(value, str):
        return value

    normalized = value.strip()
    if normalized == "":
        return []

    try:
        parsed = json.loads(normalized)
    except JSONDecodeError:
        trimmed = normalized.strip("[]")
        parts = [part.strip().strip("\"'") for part in trimmed.split(",")]
        return [part for part in parts if part]

    if isinstance(parsed, list):
        return [str(item) for item in parsed]

    return [str(parsed)]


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
    APIMART_API_KEY: str | None = None
    APIMART_BASE_URL: str = "https://api.apimart.ai/v1"
    APIMART_IMAGE_MODEL: str = "gpt-image-2-official"
    APIMART_POLL_INTERVAL_SECONDS: float = 2.0
    APIMART_POLL_TIMEOUT_SECONDS: int = 180
    JOB_QUEUE_DRIVER: str = "redis"
    JOB_QUEUE_REDIS_KEY: str = "jobs:queue"
    JOB_QUEUE_POP_TIMEOUT_SECONDS: int = 5
    JOB_SSE_POLL_INTERVAL_SECONDS: float = 0.5
    JOB_SSE_STREAM_TIMEOUT_SECONDS: int = 180
    FAL_API_KEY: str | None = None
    FAL_API_BASE_URL: str = "https://fal.run"
    BYTEDANCE_IMAGE_BASE_URL: str = "https://ark.cn-beijing.volces.com/api/v3"
    BYTEDANCE_IMAGE_API_URL: str | None = None
    BYTEDANCE_IMAGE_API_KEY: str | None = None
    IMAGE_PROVIDER_TIMEOUT_SECONDS: int = 120
    EXPERIMENT_ALL_IMAGE_TOOLS_WITH_BYTEDANCE: bool = False
    PUBLIC_ASSET_BASE_URL: str | None = None
    PUBLIC_ASSET_DIR: str = ".runtime/public-assets"
    PUBLIC_ASSET_TTL_SECONDS: int = 60 * 60

    # 鉴权
    JWT_SECRET_KEY: str = "change-this-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    ADMIN_JWT_EXPIRE_MINUTES: int = 60 * 8
    ADMIN_REFRESH_TOKEN_EXPIRE_DAYS: int = 14
    PAYLOAD_PUBLIC_SERVER_URL: str | None = None
    PAYLOAD_INTERNAL_BASE_URL: str | None = None
    PAYLOAD_ADMIN_SSO_BRIDGE_SECRET: str | None = None
    PAYLOAD_ADMIN_EMAIL: str | None = None
    PAYLOAD_ADMIN_PASSWORD: str | None = None
    PAYLOAD_API_KEY: str | None = None
    PAYLOAD_API_KEY_HEADER_MODE: str = "auto"
    PAYLOAD_HTTP_TIMEOUT_SECONDS: float = 240.0
    PAYLOAD_COLLECTION_HOME_PAGE: str = "home-pages"
    PAYLOAD_COLLECTION_PRICING_PAGE: str = "pricing-pages"
    PAYLOAD_COLLECTION_FAQ_PAGE: str = "faq-pages"
    PAYLOAD_COLLECTION_BLOGS_PAGE: str = "blogs-pages"
    PAYLOAD_COLLECTION_TOOL_LANDING_PAGE: str = "tool-landing-pages"
    PAYLOAD_COLLECTION_BLOG_POST: str = "blog-posts"
    PAYLOAD_COLLECTION_OPS_CONFIG: str = "ops-configs"

    # 业务策略
    DEFAULT_USER_CREDITS: int = 100
    MIN_EXECUTION_CREDITS: int = 5

    # Stripe 计费
    STRIPE_SECRET_KEY: str | None = None
    STRIPE_WEBHOOK_SECRET: str | None = None
    STRIPE_API_BASE_URL: str = "https://api.stripe.com/v1"
    STRIPE_PRICE_SUBSCRIPTION_PRO: str | None = None
    STRIPE_PRICE_CREDIT_PACK_SMALL: str | None = None
    STRIPE_CREDIT_PACK_SMALL_DELTA: int = 100

    # 环境行为
    AUTO_CREATE_TABLES: bool = True

    # 基础防滥用限流(每分钟)
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_LOGIN_PER_MINUTE: int = 20
    RATE_LIMIT_BILLING_PER_MINUTE: int = 15
    RATE_LIMIT_WEBHOOK_PER_MINUTE: int = 60
    RATE_LIMIT_EXECUTION_PER_MINUTE: int = 30

    # CORS
    CORS_ORIGINS: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:3010", "http://localhost:3001"]
    )

    # 日志
    LOG_FORMAT: str = "json"  # "json" 或 "colored"

    model_config = SettingsConfigDict(
        env_file=(
            _REPO_ROOT_DIR / ".env",
            _BACKEND_DIR / ".env",
        ),
        extra="ignore",
    )

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: Any) -> Any:
        """允许 Docker Compose 环境变量中的非 JSON 列表格式."""

        return _parse_cors_origins(value)


settings = Settings()
