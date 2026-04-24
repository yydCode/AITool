"""结构化 SEO 主模型与版本模型。"""

from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class SeoEntry(UUIDMixin, TimestampMixin, Base):
    """统一 SEO 条目.

    设计目标:
    1. 将历史散落在各集合 JSON 中的 SEO 字段抽象为结构化实体;
    2. 用 `entity_type + entity_id + locale` 唯一定位一个页面/资源的 SEO 配置;
    3. 通过 `status` + 发布字段支持草稿/发布治理.
    """

    __tablename__ = "seo_entries"

    entity_type: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    entity_id: Mapped[str] = mapped_column(String(128), index=True, nullable=False)
    locale: Mapped[str] = mapped_column(String(16), index=True, nullable=False)

    meta_title: Mapped[str] = mapped_column(String(255), nullable=False)
    meta_description: Mapped[str] = mapped_column(Text, nullable=False)
    canonical_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)

    robots_index: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    robots_follow: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    og_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    og_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    og_image_asset_id: Mapped[str | None] = mapped_column(String(36), nullable=True)

    twitter_card: Mapped[str | None] = mapped_column(String(32), nullable=True)
    json_ld: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)

    status: Mapped[str] = mapped_column(String(32), index=True, nullable=False, default="draft")
    updated_by: Mapped[str | None] = mapped_column(String(36), ForeignKey("admin_users.id"), nullable=True, index=True)
    published_by: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("admin_users.id"),
        nullable=True,
        index=True,
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class SeoEntryVersion(UUIDMixin, TimestampMixin, Base):
    """SEO 条目版本快照。"""

    __tablename__ = "seo_entry_versions"

    seo_entry_id: Mapped[str] = mapped_column(String(36), ForeignKey("seo_entries.id"), nullable=False, index=True)
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    snapshot: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    created_by: Mapped[str | None] = mapped_column(String(36), ForeignKey("admin_users.id"), nullable=True, index=True)
