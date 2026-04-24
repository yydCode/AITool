"""后台独立账号模型。"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class AdminUser(UUIDMixin, TimestampMixin, Base):
    """后台独立账号。

    设计说明:
    1. 后台账号与前台 `users` 账号解耦, 单独维护邮箱/密码/角色与启用状态;
    2. `linked_user_id` 仅作为审计关联兜底字段, 允许为空, 避免强耦合前台账号生命周期;
    3. `role` 当前仅保留 `admin`, 表示后台管理员。
    """

    __tablename__ = "admin_users"

    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(16), nullable=False, default="admin")
    role_scope: Mapped[str] = mapped_column(String(64), nullable=False, default="global")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    linked_user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_sso_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
