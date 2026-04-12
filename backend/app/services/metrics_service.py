"""指标仓(一期)聚合服务。"""

from __future__ import annotations

from collections import defaultdict
from datetime import UTC, datetime, timedelta

from sqlalchemy import distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import CreditLedger, Subscription, UsageLog, User
from app.schemas.metrics import (
    MetricsCostDTO,
    MetricsDashboardDTO,
    MetricsDictionaryItemDTO,
    MetricsFunnelDTO,
    MetricsRetentionDTO,
)


class MetricsService:
    """统一输出后台经营看板指标。"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_funnel_metrics(self) -> MetricsFunnelDTO:
        """计算漏斗核心指标。"""

        registered = int((await self.session.execute(select(func.count(User.id)))).scalar_one())

        activated = int(
            (
                await self.session.execute(
                    select(func.count(distinct(UsageLog.user_id))).where(UsageLog.status == "success")
                )
            ).scalar_one()
        )

        paid_from_subscription = int(
            (
                await self.session.execute(
                    select(func.count(distinct(Subscription.user_id))).where(
                        Subscription.status.in_(["active", "trialing"])
                    )
                )
            ).scalar_one()
        )

        paid_from_credit = int(
            (
                await self.session.execute(
                    select(func.count(distinct(CreditLedger.user_id))).where(CreditLedger.delta > 0)
                )
            ).scalar_one()
        )

        repurchased = int(
            (
                await self.session.execute(
                    select(func.count())
                    .select_from(
                        select(CreditLedger.user_id)
                        .where(CreditLedger.delta > 0)
                        .group_by(CreditLedger.user_id)
                        .having(func.count(CreditLedger.id) >= 2)
                        .subquery()
                    )
                )
            ).scalar_one()
        )

        return MetricsFunnelDTO(
            visitors=0,
            registered=registered,
            activated=activated,
            paid=max(paid_from_subscription, paid_from_credit),
            repurchased=repurchased,
        )

    async def get_retention_metrics(self) -> MetricsRetentionDTO:
        """按成功执行行为估算 D1/D7/D30 留存。"""

        usage_rows = (
            await self.session.execute(
                select(UsageLog.user_id, UsageLog.created_at)
                .where(UsageLog.status == "success")
                .order_by(UsageLog.user_id.asc(), UsageLog.created_at.asc())
            )
        ).all()

        if not usage_rows:
            return MetricsRetentionDTO(base_users=0, day_1=0.0, day_7=0.0, day_30=0.0)

        first_seen: dict[str, datetime] = {}
        all_events: dict[str, list[datetime]] = defaultdict(list)
        for user_id, created_at in usage_rows:
            if not isinstance(user_id, str):
                continue
            event_at = created_at
            if event_at.tzinfo is None:
                event_at = event_at.replace(tzinfo=UTC)
            all_events[user_id].append(event_at)
            if user_id not in first_seen:
                first_seen[user_id] = event_at

        base_users = len(first_seen)
        if base_users == 0:
            return MetricsRetentionDTO(base_users=0, day_1=0.0, day_7=0.0, day_30=0.0)

        d1_hits = 0
        d7_hits = 0
        d30_hits = 0
        for user_id, start_at in first_seen.items():
            events = all_events[user_id]
            if self._has_return_in_window(events, start_at=start_at, min_days=1, max_days=2):
                d1_hits += 1
            if self._has_return_in_window(events, start_at=start_at, min_days=7, max_days=8):
                d7_hits += 1
            if self._has_return_in_window(events, start_at=start_at, min_days=30, max_days=31):
                d30_hits += 1

        return MetricsRetentionDTO(
            base_users=base_users,
            day_1=round(d1_hits / base_users, 4),
            day_7=round(d7_hits / base_users, 4),
            day_30=round(d30_hits / base_users, 4),
        )

    async def get_cost_metrics(self) -> MetricsCostDTO:
        """计算成本与成功率口径。"""

        total_requests = int((await self.session.execute(select(func.count(UsageLog.id)))).scalar_one())
        success_requests = int(
            (
                await self.session.execute(
                    select(func.count(UsageLog.id)).where(UsageLog.status == "success")
                )
            ).scalar_one()
        )
        total_cost_stmt = select(func.coalesce(func.sum(UsageLog.cost), 0.0)).where(
            UsageLog.status == "success"
        )
        total_cost_raw = (await self.session.execute(total_cost_stmt)).scalar_one()
        total_cost = float(total_cost_raw)

        success_rate = 0.0
        if total_requests > 0:
            success_rate = round(success_requests / total_requests, 4)

        average_cost = 0.0
        if success_requests > 0:
            average_cost = round(total_cost / success_requests, 6)

        return MetricsCostDTO(
            total_cost=round(total_cost, 6),
            average_cost_per_success=average_cost,
            success_rate=success_rate,
            total_requests=total_requests,
            success_requests=success_requests,
        )

    async def get_dictionary(self) -> list[MetricsDictionaryItemDTO]:
        """返回经营指标字典(一期静态版本)。"""

        return [
            MetricsDictionaryItemDTO(
                key="visitor_landing_view",
                stage="visitor",
                description="访客进入首页或工具落地页。",
            ),
            MetricsDictionaryItemDTO(
                key="user_registered",
                stage="registered",
                description="用户完成注册并获得基础额度。",
            ),
            MetricsDictionaryItemDTO(
                key="first_successful_execution",
                stage="activated",
                description="用户首次成功执行工具任务。",
            ),
            MetricsDictionaryItemDTO(
                key="first_payment_success",
                stage="paid",
                description="用户首次完成订阅或点数包支付。",
            ),
            MetricsDictionaryItemDTO(
                key="repeat_payment_success",
                stage="repurchased",
                description="用户完成第二次及以上付费行为。",
            ),
        ]

    async def get_dashboard_snapshot(self) -> MetricsDashboardDTO:
        """输出后台经营看板聚合快照。"""

        funnel = await self.get_funnel_metrics()
        retention = await self.get_retention_metrics()
        cost = await self.get_cost_metrics()
        dictionary = await self.get_dictionary()

        active_subscriptions = int(
            (
                await self.session.execute(
                    select(func.count(Subscription.id)).where(Subscription.status.in_(["active", "trialing"]))
                )
            ).scalar_one()
        )

        paying_users = int(
            (
                await self.session.execute(
                    select(func.count(distinct(Subscription.user_id))).where(
                        Subscription.status.in_(["active", "trialing"])
                    )
                )
            ).scalar_one()
        )

        recent_credit_rows = (
            await self.session.execute(
                select(CreditLedger)
                .order_by(CreditLedger.created_at.desc())
                .limit(20)
            )
        ).scalars().all()

        recent_usage_rows = (
            await self.session.execute(
                select(UsageLog)
                .order_by(UsageLog.created_at.desc())
                .limit(20)
            )
        ).scalars().all()

        return MetricsDashboardDTO(
            funnel=funnel,
            retention=retention,
            cost=cost,
            dictionary=dictionary,
            subscription={
                "active_subscriptions": active_subscriptions,
                "paying_users": paying_users,
            },
            recent_credit_ledger=[
                {
                    "id": row.id,
                    "user_id": row.user_id,
                    "delta": row.delta,
                    "balance_after": row.balance_after,
                    "reason": row.reason,
                    "source_ref": row.source_ref,
                    "created_at": row.created_at.isoformat(),
                }
                for row in recent_credit_rows
            ],
            recent_usage=[
                {
                    "id": row.id,
                    "user_id": row.user_id,
                    "tool_id": row.tool_id,
                    "provider": row.provider,
                    "model": row.model,
                    "cost": row.cost,
                    "status": row.status,
                    "request_id": row.request_id,
                    "created_at": row.created_at.isoformat(),
                }
                for row in recent_usage_rows
            ],
        )

    @staticmethod
    def _has_return_in_window(
        events: list[datetime],
        *,
        start_at: datetime,
        min_days: int,
        max_days: int,
    ) -> bool:
        """判断是否在给定回访窗口内存在一次成功行为。"""

        window_start = start_at + timedelta(days=min_days)
        window_end = start_at + timedelta(days=max_days)
        return any(window_start <= event_at < window_end for event_at in events)
