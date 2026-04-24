"""add unified backoffice seo/product/runtime models"""

import sqlalchemy as sa

from alembic import op

revision = "20260417_0005"
down_revision = "20260411_0004"
branch_labels = None
depends_on = None


def _table_exists(inspector: sa.Inspector, table_name: str) -> bool:
    return table_name in inspector.get_table_names()


def _column_exists(inspector: sa.Inspector, table_name: str, column_name: str) -> bool:
    if not _table_exists(inspector, table_name):
        return False
    return any(column["name"] == column_name for column in inspector.get_columns(table_name))


def _index_exists(inspector: sa.Inspector, table_name: str, index_name: str) -> bool:
    if not _table_exists(inspector, table_name):
        return False
    return any(index["name"] == index_name for index in inspector.get_indexes(table_name))


def _create_seo_entries(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "seo_entries"):
        op.create_table(
            "seo_entries",
            sa.Column("entity_type", sa.String(length=64), nullable=False),
            sa.Column("entity_id", sa.String(length=128), nullable=False),
            sa.Column("locale", sa.String(length=16), nullable=False),
            sa.Column("meta_title", sa.String(length=255), nullable=False),
            sa.Column("meta_description", sa.Text(), nullable=False),
            sa.Column("canonical_url", sa.String(length=2048), nullable=True),
            sa.Column("robots_index", sa.Boolean(), nullable=False, server_default=sa.text("true")),
            sa.Column("robots_follow", sa.Boolean(), nullable=False, server_default=sa.text("true")),
            sa.Column("og_title", sa.String(length=255), nullable=True),
            sa.Column("og_description", sa.Text(), nullable=True),
            sa.Column("og_image_asset_id", sa.String(length=36), nullable=True),
            sa.Column("twitter_card", sa.String(length=32), nullable=True),
            sa.Column("json_ld", sa.JSON(), nullable=True),
            sa.Column("status", sa.String(length=32), nullable=False, server_default=sa.text("'draft'")),
            sa.Column("updated_by", sa.String(length=36), nullable=True),
            sa.Column("published_by", sa.String(length=36), nullable=True),
            sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["published_by"], ["admin_users.id"]),
            sa.ForeignKeyConstraint(["updated_by"], ["admin_users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_entity_type")):
        op.create_index(op.f("ix_seo_entries_entity_type"), "seo_entries", ["entity_type"], unique=False)
    if not _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_entity_id")):
        op.create_index(op.f("ix_seo_entries_entity_id"), "seo_entries", ["entity_id"], unique=False)
    if not _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_locale")):
        op.create_index(op.f("ix_seo_entries_locale"), "seo_entries", ["locale"], unique=False)
    if not _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_status")):
        op.create_index(op.f("ix_seo_entries_status"), "seo_entries", ["status"], unique=False)
    if not _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_updated_by")):
        op.create_index(op.f("ix_seo_entries_updated_by"), "seo_entries", ["updated_by"], unique=False)
    if not _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_published_by")):
        op.create_index(op.f("ix_seo_entries_published_by"), "seo_entries", ["published_by"], unique=False)
    if not _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_entity_scope")):
        op.create_index(
            op.f("ix_seo_entries_entity_scope"),
            "seo_entries",
            ["entity_type", "entity_id", "locale"],
            unique=True,
        )


def _create_seo_entry_versions(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "seo_entry_versions"):
        op.create_table(
            "seo_entry_versions",
            sa.Column("seo_entry_id", sa.String(length=36), nullable=False),
            sa.Column("version", sa.Integer(), nullable=False),
            sa.Column("snapshot", sa.JSON(), nullable=False),
            sa.Column("created_by", sa.String(length=36), nullable=True),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["created_by"], ["admin_users.id"]),
            sa.ForeignKeyConstraint(["seo_entry_id"], ["seo_entries.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "seo_entry_versions", op.f("ix_seo_entry_versions_seo_entry_id")):
        op.create_index(
            op.f("ix_seo_entry_versions_seo_entry_id"),
            "seo_entry_versions",
            ["seo_entry_id"],
            unique=False,
        )
    if not _index_exists(inspector, "seo_entry_versions", op.f("ix_seo_entry_versions_created_by")):
        op.create_index(
            op.f("ix_seo_entry_versions_created_by"),
            "seo_entry_versions",
            ["created_by"],
            unique=False,
        )
    if not _index_exists(inspector, "seo_entry_versions", op.f("ix_seo_entry_versions_version_scope")):
        op.create_index(
            op.f("ix_seo_entry_versions_version_scope"),
            "seo_entry_versions",
            ["seo_entry_id", "version"],
            unique=True,
        )


def _create_product_catalogs(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "product_catalogs"):
        op.create_table(
            "product_catalogs",
            sa.Column("tool_slug", sa.String(length=80), nullable=False),
            sa.Column("display_name", sa.String(length=120), nullable=False),
            sa.Column("summary", sa.Text(), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False, server_default=sa.text("'draft'")),
            sa.Column("sort_order", sa.Integer(), nullable=False, server_default=sa.text("0")),
            sa.Column("entry_strategy", sa.String(length=32), nullable=False, server_default=sa.text("'workspace_only'")),
            sa.Column("icon_asset_id", sa.String(length=36), nullable=True),
            sa.Column("default_locale", sa.String(length=16), nullable=False, server_default=sa.text("'en'")),
            sa.Column("updated_by", sa.String(length=36), nullable=True),
            sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["updated_by"], ["admin_users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "product_catalogs", op.f("ix_product_catalogs_tool_slug")):
        op.create_index(op.f("ix_product_catalogs_tool_slug"), "product_catalogs", ["tool_slug"], unique=True)
    if not _index_exists(inspector, "product_catalogs", op.f("ix_product_catalogs_status")):
        op.create_index(op.f("ix_product_catalogs_status"), "product_catalogs", ["status"], unique=False)
    if not _index_exists(inspector, "product_catalogs", op.f("ix_product_catalogs_sort_order")):
        op.create_index(op.f("ix_product_catalogs_sort_order"), "product_catalogs", ["sort_order"], unique=False)
    if not _index_exists(inspector, "product_catalogs", op.f("ix_product_catalogs_updated_by")):
        op.create_index(op.f("ix_product_catalogs_updated_by"), "product_catalogs", ["updated_by"], unique=False)


def _create_tool_runtime_configs(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "tool_runtime_configs"):
        op.create_table(
            "tool_runtime_configs",
            sa.Column("tool_slug", sa.String(length=80), nullable=False),
            sa.Column("primary_provider", sa.String(length=64), nullable=False),
            sa.Column("primary_model", sa.String(length=128), nullable=False),
            sa.Column("fallback_provider", sa.String(length=64), nullable=True),
            sa.Column("fallback_model", sa.String(length=128), nullable=True),
            sa.Column("timeout_seconds", sa.Integer(), nullable=False, server_default=sa.text("120")),
            sa.Column("retry_policy", sa.JSON(), nullable=False),
            sa.Column("cost_guardrail", sa.JSON(), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False, server_default=sa.text("'draft'")),
            sa.Column("updated_by", sa.String(length=36), nullable=True),
            sa.Column("published_by", sa.String(length=36), nullable=True),
            sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["published_by"], ["admin_users.id"]),
            sa.ForeignKeyConstraint(["updated_by"], ["admin_users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "tool_runtime_configs", op.f("ix_tool_runtime_configs_tool_slug")):
        op.create_index(
            op.f("ix_tool_runtime_configs_tool_slug"),
            "tool_runtime_configs",
            ["tool_slug"],
            unique=True,
        )
    if not _index_exists(inspector, "tool_runtime_configs", op.f("ix_tool_runtime_configs_status")):
        op.create_index(op.f("ix_tool_runtime_configs_status"), "tool_runtime_configs", ["status"], unique=False)
    if not _index_exists(inspector, "tool_runtime_configs", op.f("ix_tool_runtime_configs_updated_by")):
        op.create_index(op.f("ix_tool_runtime_configs_updated_by"), "tool_runtime_configs", ["updated_by"], unique=False)
    if not _index_exists(inspector, "tool_runtime_configs", op.f("ix_tool_runtime_configs_published_by")):
        op.create_index(
            op.f("ix_tool_runtime_configs_published_by"),
            "tool_runtime_configs",
            ["published_by"],
            unique=False,
        )


def _create_tool_runtime_config_versions(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "tool_runtime_config_versions"):
        op.create_table(
            "tool_runtime_config_versions",
            sa.Column("config_id", sa.String(length=36), nullable=False),
            sa.Column("version", sa.Integer(), nullable=False),
            sa.Column("snapshot", sa.JSON(), nullable=False),
            sa.Column("created_by", sa.String(length=36), nullable=True),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["config_id"], ["tool_runtime_configs.id"]),
            sa.ForeignKeyConstraint(["created_by"], ["admin_users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "tool_runtime_config_versions", op.f("ix_tool_runtime_config_versions_config_id")):
        op.create_index(
            op.f("ix_tool_runtime_config_versions_config_id"),
            "tool_runtime_config_versions",
            ["config_id"],
            unique=False,
        )
    if not _index_exists(inspector, "tool_runtime_config_versions", op.f("ix_tool_runtime_config_versions_created_by")):
        op.create_index(
            op.f("ix_tool_runtime_config_versions_created_by"),
            "tool_runtime_config_versions",
            ["created_by"],
            unique=False,
        )
    if not _index_exists(inspector, "tool_runtime_config_versions", op.f("ix_tool_runtime_config_versions_version_scope")):
        op.create_index(
            op.f("ix_tool_runtime_config_versions_version_scope"),
            "tool_runtime_config_versions",
            ["config_id", "version"],
            unique=True,
        )


def _ensure_admin_user_columns(inspector: sa.Inspector) -> None:
    if not _column_exists(inspector, "admin_users", "role_scope"):
        op.add_column(
            "admin_users",
            sa.Column("role_scope", sa.String(length=64), nullable=False, server_default=sa.text("'global'")),
        )
        inspector = sa.inspect(op.get_bind())

    if not _column_exists(inspector, "admin_users", "last_sso_at"):
        op.add_column("admin_users", sa.Column("last_sso_at", sa.DateTime(timezone=True), nullable=True))
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "admin_users", op.f("ix_admin_users_role_scope")):
        op.create_index(op.f("ix_admin_users_role_scope"), "admin_users", ["role_scope"], unique=False)


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    _ensure_admin_user_columns(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_seo_entries(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_seo_entry_versions(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_product_catalogs(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_tool_runtime_configs(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_tool_runtime_config_versions(inspector)


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())

    if _index_exists(inspector, "tool_runtime_config_versions", op.f("ix_tool_runtime_config_versions_version_scope")):
        op.drop_index(op.f("ix_tool_runtime_config_versions_version_scope"), table_name="tool_runtime_config_versions")
    if _index_exists(inspector, "tool_runtime_config_versions", op.f("ix_tool_runtime_config_versions_created_by")):
        op.drop_index(op.f("ix_tool_runtime_config_versions_created_by"), table_name="tool_runtime_config_versions")
    if _index_exists(inspector, "tool_runtime_config_versions", op.f("ix_tool_runtime_config_versions_config_id")):
        op.drop_index(op.f("ix_tool_runtime_config_versions_config_id"), table_name="tool_runtime_config_versions")
    if _table_exists(inspector, "tool_runtime_config_versions"):
        op.drop_table("tool_runtime_config_versions")

    inspector = sa.inspect(op.get_bind())
    if _index_exists(inspector, "tool_runtime_configs", op.f("ix_tool_runtime_configs_published_by")):
        op.drop_index(op.f("ix_tool_runtime_configs_published_by"), table_name="tool_runtime_configs")
    if _index_exists(inspector, "tool_runtime_configs", op.f("ix_tool_runtime_configs_updated_by")):
        op.drop_index(op.f("ix_tool_runtime_configs_updated_by"), table_name="tool_runtime_configs")
    if _index_exists(inspector, "tool_runtime_configs", op.f("ix_tool_runtime_configs_status")):
        op.drop_index(op.f("ix_tool_runtime_configs_status"), table_name="tool_runtime_configs")
    if _index_exists(inspector, "tool_runtime_configs", op.f("ix_tool_runtime_configs_tool_slug")):
        op.drop_index(op.f("ix_tool_runtime_configs_tool_slug"), table_name="tool_runtime_configs")
    if _table_exists(inspector, "tool_runtime_configs"):
        op.drop_table("tool_runtime_configs")

    inspector = sa.inspect(op.get_bind())
    if _index_exists(inspector, "product_catalogs", op.f("ix_product_catalogs_updated_by")):
        op.drop_index(op.f("ix_product_catalogs_updated_by"), table_name="product_catalogs")
    if _index_exists(inspector, "product_catalogs", op.f("ix_product_catalogs_sort_order")):
        op.drop_index(op.f("ix_product_catalogs_sort_order"), table_name="product_catalogs")
    if _index_exists(inspector, "product_catalogs", op.f("ix_product_catalogs_status")):
        op.drop_index(op.f("ix_product_catalogs_status"), table_name="product_catalogs")
    if _index_exists(inspector, "product_catalogs", op.f("ix_product_catalogs_tool_slug")):
        op.drop_index(op.f("ix_product_catalogs_tool_slug"), table_name="product_catalogs")
    if _table_exists(inspector, "product_catalogs"):
        op.drop_table("product_catalogs")

    inspector = sa.inspect(op.get_bind())
    if _index_exists(inspector, "seo_entry_versions", op.f("ix_seo_entry_versions_version_scope")):
        op.drop_index(op.f("ix_seo_entry_versions_version_scope"), table_name="seo_entry_versions")
    if _index_exists(inspector, "seo_entry_versions", op.f("ix_seo_entry_versions_created_by")):
        op.drop_index(op.f("ix_seo_entry_versions_created_by"), table_name="seo_entry_versions")
    if _index_exists(inspector, "seo_entry_versions", op.f("ix_seo_entry_versions_seo_entry_id")):
        op.drop_index(op.f("ix_seo_entry_versions_seo_entry_id"), table_name="seo_entry_versions")
    if _table_exists(inspector, "seo_entry_versions"):
        op.drop_table("seo_entry_versions")

    inspector = sa.inspect(op.get_bind())
    if _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_entity_scope")):
        op.drop_index(op.f("ix_seo_entries_entity_scope"), table_name="seo_entries")
    if _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_published_by")):
        op.drop_index(op.f("ix_seo_entries_published_by"), table_name="seo_entries")
    if _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_updated_by")):
        op.drop_index(op.f("ix_seo_entries_updated_by"), table_name="seo_entries")
    if _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_status")):
        op.drop_index(op.f("ix_seo_entries_status"), table_name="seo_entries")
    if _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_locale")):
        op.drop_index(op.f("ix_seo_entries_locale"), table_name="seo_entries")
    if _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_entity_id")):
        op.drop_index(op.f("ix_seo_entries_entity_id"), table_name="seo_entries")
    if _index_exists(inspector, "seo_entries", op.f("ix_seo_entries_entity_type")):
        op.drop_index(op.f("ix_seo_entries_entity_type"), table_name="seo_entries")
    if _table_exists(inspector, "seo_entries"):
        op.drop_table("seo_entries")

    inspector = sa.inspect(op.get_bind())
    if _index_exists(inspector, "admin_users", op.f("ix_admin_users_role_scope")):
        op.drop_index(op.f("ix_admin_users_role_scope"), table_name="admin_users")
    if _column_exists(inspector, "admin_users", "last_sso_at"):
        op.drop_column("admin_users", "last_sso_at")
    if _column_exists(inspector, "admin_users", "role_scope"):
        op.drop_column("admin_users", "role_scope")
