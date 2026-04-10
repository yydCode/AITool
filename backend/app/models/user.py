"""用户模型。"""

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class User(UUIDMixin, TimestampMixin, Base):
    """平台用户。"""

    __tablename__ = "users"

    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    credits: Mapped[int] = mapped_column(Integer, nullable=False, default=100)
    plan: Mapped[str] = mapped_column(String(32), nullable=False, default="free")
    cms_role: Mapped[str] = mapped_column(String(16), nullable=False, default="editor")
    backoffice_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    last_backoffice_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    usage_logs = relationship("UsageLog", back_populates="user", lazy="selectin")
    api_keys = relationship("APIKey", back_populates="user", lazy="selectin")
    subscriptions = relationship("Subscription", back_populates="user", lazy="selectin")
    credit_ledger_entries = relationship("CreditLedger", back_populates="user", lazy="selectin")
    entitlement_snapshots = relationship("EntitlementSnapshot", back_populates="user", lazy="selectin")
