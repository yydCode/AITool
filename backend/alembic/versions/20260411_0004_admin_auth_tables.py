"""add admin auth tables"""

import sqlalchemy as sa

from alembic import op

revision = "20260411_0004"
down_revision = "20260409_0003"
branch_labels = None
depends_on = None


def _table_exists(inspector: sa.Inspector, table_name: str) -> bool:
    return table_name in inspector.get_table_names()


def _index_exists(inspector: sa.Inspector, table_name: str, index_name: str) -> bool:
    return any(index["name"] == index_name for index in inspector.get_indexes(table_name))


def _create_admin_users(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "admin_users"):
        op.create_table(
            "admin_users",
            sa.Column("email", sa.String(length=255), nullable=False),
            sa.Column("name", sa.String(length=120), nullable=False),
            sa.Column("password_hash", sa.String(length=255), nullable=False),
            sa.Column("role", sa.String(length=16), nullable=False),
            sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
            sa.Column("linked_user_id", sa.String(length=36), nullable=True),
            sa.Column("last_login_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["linked_user_id"], ["users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "admin_users", op.f("ix_admin_users_email")):
        op.create_index(op.f("ix_admin_users_email"), "admin_users", ["email"], unique=True)
    if not _index_exists(inspector, "admin_users", op.f("ix_admin_users_linked_user_id")):
        op.create_index(op.f("ix_admin_users_linked_user_id"), "admin_users", ["linked_user_id"], unique=False)


def _create_admin_sessions(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "admin_sessions"):
        op.create_table(
            "admin_sessions",
            sa.Column("admin_user_id", sa.String(length=36), nullable=False),
            sa.Column("refresh_token_hash", sa.String(length=128), nullable=False),
            sa.Column("device_id", sa.String(length=128), nullable=False),
            sa.Column("user_agent", sa.Text(), nullable=True),
            sa.Column("ip_address", sa.String(length=64), nullable=True),
            sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["admin_user_id"], ["admin_users.id"]),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("refresh_token_hash"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "admin_sessions", op.f("ix_admin_sessions_admin_user_id")):
        op.create_index(op.f("ix_admin_sessions_admin_user_id"), "admin_sessions", ["admin_user_id"], unique=False)
    if not _index_exists(inspector, "admin_sessions", op.f("ix_admin_sessions_refresh_token_hash")):
        op.create_index(
            op.f("ix_admin_sessions_refresh_token_hash"),
            "admin_sessions",
            ["refresh_token_hash"],
            unique=True,
        )
    if not _index_exists(inspector, "admin_sessions", op.f("ix_admin_sessions_device_id")):
        op.create_index(op.f("ix_admin_sessions_device_id"), "admin_sessions", ["device_id"], unique=False)


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    _create_admin_users(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_admin_sessions(inspector)


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())

    if _index_exists(inspector, "admin_sessions", op.f("ix_admin_sessions_device_id")):
        op.drop_index(op.f("ix_admin_sessions_device_id"), table_name="admin_sessions")
    if _index_exists(inspector, "admin_sessions", op.f("ix_admin_sessions_refresh_token_hash")):
        op.drop_index(op.f("ix_admin_sessions_refresh_token_hash"), table_name="admin_sessions")
    if _index_exists(inspector, "admin_sessions", op.f("ix_admin_sessions_admin_user_id")):
        op.drop_index(op.f("ix_admin_sessions_admin_user_id"), table_name="admin_sessions")
    if _table_exists(inspector, "admin_sessions"):
        op.drop_table("admin_sessions")

    inspector = sa.inspect(op.get_bind())
    if _index_exists(inspector, "admin_users", op.f("ix_admin_users_linked_user_id")):
        op.drop_index(op.f("ix_admin_users_linked_user_id"), table_name="admin_users")
    if _index_exists(inspector, "admin_users", op.f("ix_admin_users_email")):
        op.drop_index(op.f("ix_admin_users_email"), table_name="admin_users")
    if _table_exists(inspector, "admin_users"):
        op.drop_table("admin_users")
