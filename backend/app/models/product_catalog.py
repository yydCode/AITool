"""统一后台产品目录模型。"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class ProductCatalog(UUIDMixin, TimestampMixin, Base):
    """公开产品目录条目.

    约束:
    1. `tool_slug` 与公开工具 slug 一一对应;
    2. `entry_strategy` 控制该产品入口路由策略(如 workspace-only).
    """

    __tablename__ = "product_catalogs"

    tool_slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(32), index=True, nullable=False, default="draft")
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0, index=True)
    entry_strategy: Mapped[str] = mapped_column(String(32), nullable=False, default="workspace_only")
    icon_asset_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    default_locale: Mapped[str] = mapped_column(String(16), nullable=False, default="en")

    updated_by: Mapped[str | None] = mapped_column(String(36), ForeignKey("admin_users.id"), nullable=True, index=True)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
