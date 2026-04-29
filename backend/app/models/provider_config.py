"""图片供应商配置模型。"""

from __future__ import annotations

from typing import Any

from sqlalchemy import JSON, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class ProviderConfig(UUIDMixin, TimestampMixin, Base):
    """图片供应商运行配置。"""

    __tablename__ = "provider_configs"

    provider: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    default_model: Mapped[str] = mapped_column(String(128), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="active")
    timeout_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=180)
    retry_policy: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    cost_guardrail: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
