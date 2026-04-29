"""供应商配置仓储。"""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import ProviderConfig


class ProviderConfigRepository:
    """供应商配置数据访问层。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def list_all(self) -> list[ProviderConfig]:
        result = await self.session.execute(select(ProviderConfig).order_by(ProviderConfig.provider.asc()))
        return list(result.scalars().all())

    async def get_by_provider(self, provider: str) -> ProviderConfig | None:
        result = await self.session.execute(select(ProviderConfig).where(ProviderConfig.provider == provider))
        return result.scalar_one_or_none()

    async def get_or_create(
        self,
        *,
        provider: str,
        display_name: str,
        default_model: str,
        status: str,
        timeout_seconds: int,
        retry_policy: dict[str, object],
        cost_guardrail: dict[str, object],
    ) -> ProviderConfig:
        row = await self.get_by_provider(provider)
        if row is None:
            row = ProviderConfig(
                provider=provider,
                display_name=display_name,
                default_model=default_model,
                status=status,
                timeout_seconds=timeout_seconds,
                retry_policy=retry_policy,
                cost_guardrail=cost_guardrail,
            )
            self.session.add(row)
        else:
            row.display_name = display_name
            row.default_model = default_model
            row.status = status
            row.timeout_seconds = timeout_seconds
            row.retry_policy = retry_policy
            row.cost_guardrail = cost_guardrail

        await self.session.flush()
        await self.session.refresh(row)
        return row
