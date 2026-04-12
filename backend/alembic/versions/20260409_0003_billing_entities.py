"""add billing entities"""

import sqlalchemy as sa

from alembic import op

revision = "20260409_0003"
down_revision = "20260317_0002"
branch_labels = None
depends_on = None


def _table_exists(inspector: sa.Inspector, table_name: str) -> bool:
    return table_name in inspector.get_table_names()


def _column_exists(inspector: sa.Inspector, table_name: str, column_name: str) -> bool:
    return any(column["name"] == column_name for column in inspector.get_columns(table_name))


def _index_exists(inspector: sa.Inspector, table_name: str, index_name: str) -> bool:
    return any(index["name"] == index_name for index in inspector.get_indexes(table_name))


def _create_subscriptions(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "subscriptions"):
        op.create_table(
            "subscriptions",
            sa.Column("user_id", sa.String(length=36), nullable=False),
            sa.Column("stripe_customer_id", sa.String(length=128), nullable=False),
            sa.Column("stripe_subscription_id", sa.String(length=128), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False),
            sa.Column("plan_code", sa.String(length=64), nullable=False),
            sa.Column("current_period_start", sa.DateTime(timezone=True), nullable=True),
            sa.Column("current_period_end", sa.DateTime(timezone=True), nullable=True),
            sa.Column("cancel_at_period_end", sa.Boolean(), nullable=False),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "subscriptions", op.f("ix_subscriptions_user_id")):
        op.create_index(op.f("ix_subscriptions_user_id"), "subscriptions", ["user_id"], unique=False)
    if not _index_exists(inspector, "subscriptions", op.f("ix_subscriptions_stripe_customer_id")):
        op.create_index(op.f("ix_subscriptions_stripe_customer_id"), "subscriptions", ["stripe_customer_id"], unique=False)
    if not _index_exists(inspector, "subscriptions", op.f("ix_subscriptions_stripe_subscription_id")):
        op.create_index(
            op.f("ix_subscriptions_stripe_subscription_id"),
            "subscriptions",
            ["stripe_subscription_id"],
            unique=True,
        )


def _create_credit_ledger(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "credit_ledger"):
        op.create_table(
            "credit_ledger",
            sa.Column("user_id", sa.String(length=36), nullable=False),
            sa.Column("delta", sa.Integer(), nullable=False),
            sa.Column("balance_after", sa.Integer(), nullable=False),
            sa.Column("reason", sa.String(length=64), nullable=False),
            sa.Column("source_type", sa.String(length=64), nullable=False),
            sa.Column("source_ref", sa.String(length=128), nullable=True),
            sa.Column("idempotency_key", sa.String(length=128), nullable=False),
            sa.Column("memo", sa.Text(), nullable=True),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("idempotency_key"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "credit_ledger", op.f("ix_credit_ledger_user_id")):
        op.create_index(op.f("ix_credit_ledger_user_id"), "credit_ledger", ["user_id"], unique=False)
    if not _index_exists(inspector, "credit_ledger", op.f("ix_credit_ledger_idempotency_key")):
        op.create_index(op.f("ix_credit_ledger_idempotency_key"), "credit_ledger", ["idempotency_key"], unique=True)


def _create_entitlement_snapshots(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "entitlement_snapshots"):
        op.create_table(
            "entitlement_snapshots",
            sa.Column("user_id", sa.String(length=36), nullable=False),
            sa.Column("plan_code", sa.String(length=64), nullable=False),
            sa.Column("monthly_credits", sa.Integer(), nullable=False),
            sa.Column("max_resolution", sa.String(length=32), nullable=True),
            sa.Column("features", sa.JSON(), nullable=False),
            sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "entitlement_snapshots", op.f("ix_entitlement_snapshots_user_id")):
        op.create_index(
            op.f("ix_entitlement_snapshots_user_id"),
            "entitlement_snapshots",
            ["user_id"],
            unique=False,
        )


def _ensure_user_backoffice_columns(inspector: sa.Inspector) -> None:
    if not _column_exists(inspector, "users", "cms_role"):
        op.add_column(
            "users",
            sa.Column("cms_role", sa.String(length=16), nullable=False, server_default=sa.text("'editor'")),
        )
    if not _column_exists(inspector, "users", "backoffice_enabled"):
        op.add_column(
            "users",
            sa.Column("backoffice_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        )
    if not _column_exists(inspector, "users", "last_backoffice_login_at"):
        op.add_column(
            "users",
            sa.Column("last_backoffice_login_at", sa.DateTime(timezone=True), nullable=True),
        )


def _create_user_sessions(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "user_sessions"):
        op.create_table(
            "user_sessions",
            sa.Column("user_id", sa.String(length=36), nullable=False),
            sa.Column("refresh_token_hash", sa.String(length=128), nullable=False),
            sa.Column("device_id", sa.String(length=128), nullable=False),
            sa.Column("user_agent", sa.Text(), nullable=True),
            sa.Column("ip_address", sa.String(length=64), nullable=True),
            sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("refresh_token_hash"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "user_sessions", op.f("ix_user_sessions_user_id")):
        op.create_index(op.f("ix_user_sessions_user_id"), "user_sessions", ["user_id"], unique=False)
    if not _index_exists(inspector, "user_sessions", op.f("ix_user_sessions_refresh_token_hash")):
        op.create_index(
            op.f("ix_user_sessions_refresh_token_hash"),
            "user_sessions",
            ["refresh_token_hash"],
            unique=True,
        )
    if not _index_exists(inspector, "user_sessions", op.f("ix_user_sessions_device_id")):
        op.create_index(op.f("ix_user_sessions_device_id"), "user_sessions", ["device_id"], unique=False)


def _create_audit_logs(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "audit_logs"):
        op.create_table(
            "audit_logs",
            sa.Column("user_id", sa.String(length=36), nullable=True),
            sa.Column("action", sa.String(length=64), nullable=False),
            sa.Column("resource_type", sa.String(length=64), nullable=False),
            sa.Column("resource_id", sa.String(length=128), nullable=True),
            sa.Column("detail", sa.JSON(), nullable=False),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "audit_logs", op.f("ix_audit_logs_user_id")):
        op.create_index(op.f("ix_audit_logs_user_id"), "audit_logs", ["user_id"], unique=False)
    if not _index_exists(inspector, "audit_logs", op.f("ix_audit_logs_action")):
        op.create_index(op.f("ix_audit_logs_action"), "audit_logs", ["action"], unique=False)


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    _create_subscriptions(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_credit_ledger(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_entitlement_snapshots(inspector)
    inspector = sa.inspect(op.get_bind())
    _ensure_user_backoffice_columns(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_user_sessions(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_audit_logs(inspector)


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())

    if _index_exists(inspector, "audit_logs", op.f("ix_audit_logs_action")):
        op.drop_index(op.f("ix_audit_logs_action"), table_name="audit_logs")
    if _index_exists(inspector, "audit_logs", op.f("ix_audit_logs_user_id")):
        op.drop_index(op.f("ix_audit_logs_user_id"), table_name="audit_logs")
    if _table_exists(inspector, "audit_logs"):
        op.drop_table("audit_logs")
    inspector = sa.inspect(op.get_bind())

    if _index_exists(inspector, "user_sessions", op.f("ix_user_sessions_device_id")):
        op.drop_index(op.f("ix_user_sessions_device_id"), table_name="user_sessions")
    if _index_exists(inspector, "user_sessions", op.f("ix_user_sessions_refresh_token_hash")):
        op.drop_index(op.f("ix_user_sessions_refresh_token_hash"), table_name="user_sessions")
    if _index_exists(inspector, "user_sessions", op.f("ix_user_sessions_user_id")):
        op.drop_index(op.f("ix_user_sessions_user_id"), table_name="user_sessions")
    if _table_exists(inspector, "user_sessions"):
        op.drop_table("user_sessions")
    inspector = sa.inspect(op.get_bind())

    if _column_exists(inspector, "users", "last_backoffice_login_at"):
        op.drop_column("users", "last_backoffice_login_at")
    if _column_exists(inspector, "users", "backoffice_enabled"):
        op.drop_column("users", "backoffice_enabled")
    if _column_exists(inspector, "users", "cms_role"):
        op.drop_column("users", "cms_role")
    inspector = sa.inspect(op.get_bind())

    if _index_exists(inspector, "entitlement_snapshots", op.f("ix_entitlement_snapshots_user_id")):
        op.drop_index(op.f("ix_entitlement_snapshots_user_id"), table_name="entitlement_snapshots")
    if _table_exists(inspector, "entitlement_snapshots"):
        op.drop_table("entitlement_snapshots")
    inspector = sa.inspect(op.get_bind())

    if _index_exists(inspector, "credit_ledger", op.f("ix_credit_ledger_idempotency_key")):
        op.drop_index(op.f("ix_credit_ledger_idempotency_key"), table_name="credit_ledger")
    if _index_exists(inspector, "credit_ledger", op.f("ix_credit_ledger_user_id")):
        op.drop_index(op.f("ix_credit_ledger_user_id"), table_name="credit_ledger")
    if _table_exists(inspector, "credit_ledger"):
        op.drop_table("credit_ledger")
    inspector = sa.inspect(op.get_bind())

    if _index_exists(inspector, "subscriptions", op.f("ix_subscriptions_stripe_subscription_id")):
        op.drop_index(op.f("ix_subscriptions_stripe_subscription_id"), table_name="subscriptions")
    if _index_exists(inspector, "subscriptions", op.f("ix_subscriptions_stripe_customer_id")):
        op.drop_index(op.f("ix_subscriptions_stripe_customer_id"), table_name="subscriptions")
    if _index_exists(inspector, "subscriptions", op.f("ix_subscriptions_user_id")):
        op.drop_index(op.f("ix_subscriptions_user_id"), table_name="subscriptions")
    if _table_exists(inspector, "subscriptions"):
        op.drop_table("subscriptions")
