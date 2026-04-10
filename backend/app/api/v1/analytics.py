"""增长与漏斗看板 API。"""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db_session
from app.models import CreditLedger, Subscription, UsageLog, User
from app.schemas.analytics import (
    FunnelEventDictionaryItem,
    FunnelEventDictionaryResponse,
    FunnelMetricsResponse,
)

router = APIRouter(prefix="/api/v1/analytics", tags=["analytics"])


@router.get("/funnel", response_model=FunnelMetricsResponse)
async def get_funnel_metrics(
    _: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> FunnelMetricsResponse:
    """
    返回可按周看趋势的漏斗核心指标。

    当前阶段采用仓库内可计算口径:
    - visitors: 预留字段(待前端事件管道接入后替换)
    - registered: 用户总数
    - activated: 有执行记录的用户数
    - paid: 有订阅或正向充值账本的用户数
    - repurchased: 有两笔及以上正向充值账本的用户数
    """
    registered = int((await session.execute(select(func.count(User.id)))).scalar_one())

    activated = int(
        (
            await session.execute(
                select(func.count(distinct(UsageLog.user_id))).where(UsageLog.status == "success")
            )
        ).scalar_one()
    )

    paid_from_subscription = int(
        (
            await session.execute(
                select(func.count(distinct(Subscription.user_id))).where(
                    Subscription.status.in_(["active", "trialing"])
                )
            )
        ).scalar_one()
    )

    paid_from_credit = int(
        (
            await session.execute(
                select(func.count(distinct(CreditLedger.user_id))).where(CreditLedger.delta > 0)
            )
        ).scalar_one()
    )

    repurchased = int(
        (
            await session.execute(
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

    return FunnelMetricsResponse(
        visitors=0,
        registered=registered,
        activated=activated,
        paid=max(paid_from_subscription, paid_from_credit),
        repurchased=repurchased,
    )


@router.get("/funnel/events", response_model=FunnelEventDictionaryResponse)
async def get_funnel_event_dictionary(
    _: User = Depends(get_current_user),
) -> FunnelEventDictionaryResponse:
    return FunnelEventDictionaryResponse(
        items=[
            FunnelEventDictionaryItem(
                key="visitor_landing_view",
                stage="visitor",
                description="访客进入首页或工具落地页。",
            ),
            FunnelEventDictionaryItem(
                key="user_registered",
                stage="registered",
                description="用户完成注册并获得基础额度。",
            ),
            FunnelEventDictionaryItem(
                key="first_successful_execution",
                stage="activated",
                description="用户首次成功执行工具任务。",
            ),
            FunnelEventDictionaryItem(
                key="first_payment_success",
                stage="paid",
                description="用户首次完成订阅或点数包支付。",
            ),
            FunnelEventDictionaryItem(
                key="repeat_payment_success",
                stage="repurchased",
                description="用户完成第二次及以上付费行为。",
            ),
        ]
    )
