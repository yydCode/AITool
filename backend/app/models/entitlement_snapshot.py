"""权益快照模型。"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class EntitlementSnapshot(UUIDMixin, TimestampMixin, Base):
    """记录某个时点生效的权益集合, 便于回放历史计费决策。"""

    __tablename__ = "entitlement_snapshots"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True, nullable=False)
    plan_code: Mapped[str] = mapped_column(String(64), nullable=False, default="free")
    monthly_credits: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    max_resolution: Mapped[str | None] = mapped_column(String(32), nullable=True)
    features: Mapped[dict[str, object]] = mapped_column(JSON, nullable=False, default=dict)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="entitlement_snapshots", lazy="selectin")
