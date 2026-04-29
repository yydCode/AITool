"""能力组仓储。"""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Capability


class CapabilityRepository:
    """能力组数据访问层。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def list_public(self) -> list[Capability]:
        result = await self.session.execute(
            select(Capability)
            .where(Capability.is_active.is_(True))
            .order_by(Capability.sort_order.asc(), Capability.slug.asc())
        )
        return list(result.scalars().all())

    async def get_by_slug(self, slug: str) -> Capability | None:
        result = await self.session.execute(select(Capability).where(Capability.slug == slug))
        return result.scalar_one_or_none()

    async def get_or_create(
        self,
        *,
        slug: str,
        name: str,
        description: str,
        category: str,
        mode: str,
        input_schema: dict[str, object],
        ui_schema: dict[str, object],
        default_model: str,
        is_active: bool,
        sort_order: int,
    ) -> Capability:
        row = await self.get_by_slug(slug)
        if row is None:
            row = Capability(
                slug=slug,
                name=name,
                description=description,
                category=category,
                mode=mode,
                input_schema=input_schema,
                ui_schema=ui_schema,
                default_model=default_model,
                is_active=is_active,
                sort_order=sort_order,
            )
            self.session.add(row)
        else:
            row.name = name
            row.description = description
            row.category = category
            row.mode = mode
            row.input_schema = input_schema
            row.ui_schema = ui_schema
            row.default_model = default_model
            row.is_active = is_active
            row.sort_order = sort_order

        await self.session.flush()
        await self.session.refresh(row)
        return row
