"""计费仓储。"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import CreditLedger, EntitlementSnapshot, Subscription


class BillingRepository:
    """集中封装订阅与额度账本的数据访问。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_subscription_by_user(self, user_id: str) -> Subscription | None:
        result = await self.session.execute(
            select(Subscription).where(Subscription.user_id == user_id).order_by(Subscription.created_at.desc())
        )
        return result.scalars().first()

    async def get_subscription_by_stripe_id(self, stripe_subscription_id: str) -> Subscription | None:
        result = await self.session.execute(
            select(Subscription).where(Subscription.stripe_subscription_id == stripe_subscription_id)
        )
        return result.scalar_one_or_none()

    async def save_subscription(
        self,
        *,
        user_id: str,
        stripe_customer_id: str,
        stripe_subscription_id: str,
        status: str,
        plan_code: str,
        current_period_start: datetime | None,
        current_period_end: datetime | None,
        cancel_at_period_end: bool,
    ) -> Subscription:
        subscription = await self.get_subscription_by_stripe_id(stripe_subscription_id)
        if subscription is None:
            subscription = Subscription(
                user_id=user_id,
                stripe_customer_id=stripe_customer_id,
                stripe_subscription_id=stripe_subscription_id,
                status=status,
                plan_code=plan_code,
                current_period_start=current_period_start,
                current_period_end=current_period_end,
                cancel_at_period_end=cancel_at_period_end,
            )
            self.session.add(subscription)
            await self.session.flush()
            await self.session.refresh(subscription)
            return subscription

        subscription.user_id = user_id
        subscription.stripe_customer_id = stripe_customer_id
        subscription.status = status
        subscription.plan_code = plan_code
        subscription.current_period_start = current_period_start
        subscription.current_period_end = current_period_end
        subscription.cancel_at_period_end = cancel_at_period_end
        await self.session.flush()
        await self.session.refresh(subscription)
        return subscription

    async def get_credit_ledger_by_idempotency_key(self, key: str) -> CreditLedger | None:
        result = await self.session.execute(select(CreditLedger).where(CreditLedger.idempotency_key == key))
        return result.scalar_one_or_none()

    async def create_credit_ledger(
        self,
        *,
        user_id: str,
        delta: int,
        balance_after: int,
        reason: str,
        source_type: str,
        source_ref: str | None,
        idempotency_key: str,
        memo: str | None = None,
    ) -> CreditLedger:
        row = CreditLedger(
            user_id=user_id,
            delta=delta,
            balance_after=balance_after,
            reason=reason,
            source_type=source_type,
            source_ref=source_ref,
            idempotency_key=idempotency_key,
            memo=memo,
        )
        self.session.add(row)
        await self.session.flush()
        await self.session.refresh(row)
        return row

    async def create_entitlement_snapshot(
        self,
        *,
        user_id: str,
        plan_code: str,
        monthly_credits: int,
        max_resolution: str | None,
        features: dict[str, object],
        expires_at: datetime | None,
    ) -> EntitlementSnapshot:
        row = EntitlementSnapshot(
            user_id=user_id,
            plan_code=plan_code,
            monthly_credits=monthly_credits,
            max_resolution=max_resolution,
            features=features,
            expires_at=expires_at,
        )
        self.session.add(row)
        await self.session.flush()
        await self.session.refresh(row)
        return row

