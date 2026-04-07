"""add image usage tracking fields"""

import sqlalchemy as sa

from alembic import op

revision = "20260317_0002"
down_revision = "20260312_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "usage_logs",
        sa.Column("provider", sa.String(length=32), nullable=False, server_default=sa.text("'litellm'")),
    )
    op.add_column(
        "usage_logs",
        sa.Column("image_count", sa.Integer(), nullable=False, server_default=sa.text("0")),
    )
    op.add_column(
        "usage_logs",
        sa.Column("resolution", sa.String(length=32), nullable=True),
    )
    op.add_column(
        "usage_logs",
        sa.Column("routing_mode", sa.String(length=32), nullable=False, server_default=sa.text("'primary'")),
    )


def downgrade() -> None:
    op.drop_column("usage_logs", "routing_mode")
    op.drop_column("usage_logs", "resolution")
    op.drop_column("usage_logs", "image_count")
    op.drop_column("usage_logs", "provider")
