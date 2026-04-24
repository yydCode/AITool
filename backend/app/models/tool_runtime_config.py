"""工具运行配置治理模型。"""

from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class ToolRuntimeConfig(UUIDMixin, TimestampMixin, Base):
    """工具运行配置主表。"""

    __tablename__ = "tool_runtime_configs"

    tool_slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    primary_provider: Mapped[str] = mapped_column(String(64), nullable=False)
    primary_model: Mapped[str] = mapped_column(String(128), nullable=False)
    fallback_provider: Mapped[str | None] = mapped_column(String(64), nullable=True)
    fallback_model: Mapped[str | None] = mapped_column(String(128), nullable=True)

    timeout_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=120)
    retry_policy: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    cost_guardrail: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)

    status: Mapped[str] = mapped_column(String(32), index=True, nullable=False, default="draft")
    updated_by: Mapped[str | None] = mapped_column(String(36), ForeignKey("admin_users.id"), nullable=True, index=True)
    published_by: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("admin_users.id"),
        nullable=True,
        index=True,
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class ToolRuntimeConfigVersion(UUIDMixin, TimestampMixin, Base):
    """工具运行配置版本快照。"""

    __tablename__ = "tool_runtime_config_versions"

    config_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("tool_runtime_configs.id"),
        nullable=False,
        index=True,
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    snapshot: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    created_by: Mapped[str | None] = mapped_column(String(36), ForeignKey("admin_users.id"), nullable=True, index=True)
