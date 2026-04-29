"""能力组模型。"""

from __future__ import annotations

from typing import Any

from sqlalchemy import JSON, Boolean, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class Capability(UUIDMixin, TimestampMixin, Base):
    """公开能力组定义。"""

    __tablename__ = "capabilities"

    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False, default="image")
    mode: Mapped[str] = mapped_column(String(32), nullable=False, default="image")
    input_schema: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    ui_schema: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    default_model: Mapped[str] = mapped_column(String(128), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    jobs = relationship("Job", back_populates="capability", lazy="selectin")
