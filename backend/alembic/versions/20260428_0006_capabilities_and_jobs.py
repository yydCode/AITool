"""add capabilities, provider configs, jobs, and job outputs"""

import sqlalchemy as sa

from alembic import op

revision = "20260428_0006"
down_revision = "20260417_0005"
branch_labels = None
depends_on = None


def _table_exists(inspector: sa.Inspector, table_name: str) -> bool:
    return table_name in inspector.get_table_names()


def _index_exists(inspector: sa.Inspector, table_name: str, index_name: str) -> bool:
    if not _table_exists(inspector, table_name):
        return False
    return any(index["name"] == index_name for index in inspector.get_indexes(table_name))


def _create_capabilities(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "capabilities"):
        op.create_table(
            "capabilities",
            sa.Column("slug", sa.String(length=80), nullable=False),
            sa.Column("name", sa.String(length=120), nullable=False),
            sa.Column("description", sa.Text(), nullable=False),
            sa.Column("category", sa.String(length=32), nullable=False, server_default=sa.text("'image'")),
            sa.Column("mode", sa.String(length=32), nullable=False, server_default=sa.text("'image'")),
            sa.Column("input_schema", sa.JSON(), nullable=False),
            sa.Column("ui_schema", sa.JSON(), nullable=False),
            sa.Column("default_model", sa.String(length=128), nullable=False),
            sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
            sa.Column("sort_order", sa.Integer(), nullable=False, server_default=sa.text("0")),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "capabilities", op.f("ix_capabilities_slug")):
        op.create_index(op.f("ix_capabilities_slug"), "capabilities", ["slug"], unique=True)


def _create_provider_configs(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "provider_configs"):
        op.create_table(
            "provider_configs",
            sa.Column("provider", sa.String(length=64), nullable=False),
            sa.Column("display_name", sa.String(length=120), nullable=False),
            sa.Column("default_model", sa.String(length=128), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False, server_default=sa.text("'active'")),
            sa.Column("timeout_seconds", sa.Integer(), nullable=False, server_default=sa.text("180")),
            sa.Column("retry_policy", sa.JSON(), nullable=False),
            sa.Column("cost_guardrail", sa.JSON(), nullable=False),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "provider_configs", op.f("ix_provider_configs_provider")):
        op.create_index(op.f("ix_provider_configs_provider"), "provider_configs", ["provider"], unique=True)


def _create_jobs(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "jobs"):
        op.create_table(
            "jobs",
            sa.Column("user_id", sa.String(length=36), nullable=False),
            sa.Column("capability_id", sa.String(length=36), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False, server_default=sa.text("'created'")),
            sa.Column("provider", sa.String(length=64), nullable=False),
            sa.Column("provider_model", sa.String(length=128), nullable=False),
            sa.Column("provider_task_id", sa.String(length=128), nullable=True),
            sa.Column("request_payload", sa.JSON(), nullable=False),
            sa.Column("normalized_params", sa.JSON(), nullable=False),
            sa.Column("request_id", sa.String(length=64), nullable=False),
            sa.Column("latency_ms", sa.Integer(), nullable=True),
            sa.Column("cost", sa.Float(), nullable=False, server_default=sa.text("0")),
            sa.Column("error_code", sa.String(length=64), nullable=True),
            sa.Column("error_message", sa.Text(), nullable=True),
            sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["capability_id"], ["capabilities.id"]),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "jobs", op.f("ix_jobs_user_id")):
        op.create_index(op.f("ix_jobs_user_id"), "jobs", ["user_id"], unique=False)
    if not _index_exists(inspector, "jobs", op.f("ix_jobs_capability_id")):
        op.create_index(op.f("ix_jobs_capability_id"), "jobs", ["capability_id"], unique=False)
    if not _index_exists(inspector, "jobs", op.f("ix_jobs_status")):
        op.create_index(op.f("ix_jobs_status"), "jobs", ["status"], unique=False)
    if not _index_exists(inspector, "jobs", op.f("ix_jobs_provider_task_id")):
        op.create_index(op.f("ix_jobs_provider_task_id"), "jobs", ["provider_task_id"], unique=False)
    if not _index_exists(inspector, "jobs", op.f("ix_jobs_request_id")):
        op.create_index(op.f("ix_jobs_request_id"), "jobs", ["request_id"], unique=False)


def _create_job_outputs(inspector: sa.Inspector) -> None:
    if not _table_exists(inspector, "job_outputs"):
        op.create_table(
            "job_outputs",
            sa.Column("job_id", sa.String(length=36), nullable=False),
            sa.Column("role", sa.String(length=16), nullable=False, server_default=sa.text("'output'")),
            sa.Column("asset_url", sa.Text(), nullable=False),
            sa.Column("mime_type", sa.String(length=120), nullable=True),
            sa.Column("filename", sa.String(length=255), nullable=True),
            sa.Column("width", sa.Integer(), nullable=True),
            sa.Column("height", sa.Integer(), nullable=True),
            sa.Column("size_bytes", sa.Integer(), nullable=True),
            sa.Column("sort_order", sa.Integer(), nullable=False, server_default=sa.text("0")),
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["job_id"], ["jobs.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        inspector = sa.inspect(op.get_bind())

    if not _index_exists(inspector, "job_outputs", op.f("ix_job_outputs_job_id")):
        op.create_index(op.f("ix_job_outputs_job_id"), "job_outputs", ["job_id"], unique=False)


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    _create_capabilities(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_provider_configs(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_jobs(inspector)
    inspector = sa.inspect(op.get_bind())
    _create_job_outputs(inspector)


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if _table_exists(inspector, "job_outputs"):
        op.drop_index(op.f("ix_job_outputs_job_id"), table_name="job_outputs")
        op.drop_table("job_outputs")
        inspector = sa.inspect(bind)

    if _table_exists(inspector, "jobs"):
        op.drop_index(op.f("ix_jobs_request_id"), table_name="jobs")
        op.drop_index(op.f("ix_jobs_provider_task_id"), table_name="jobs")
        op.drop_index(op.f("ix_jobs_status"), table_name="jobs")
        op.drop_index(op.f("ix_jobs_capability_id"), table_name="jobs")
        op.drop_index(op.f("ix_jobs_user_id"), table_name="jobs")
        op.drop_table("jobs")
        inspector = sa.inspect(bind)

    if _table_exists(inspector, "provider_configs"):
        op.drop_index(op.f("ix_provider_configs_provider"), table_name="provider_configs")
        op.drop_table("provider_configs")
        inspector = sa.inspect(bind)

    if _table_exists(inspector, "capabilities"):
        op.drop_index(op.f("ix_capabilities_slug"), table_name="capabilities")
        op.drop_table("capabilities")
