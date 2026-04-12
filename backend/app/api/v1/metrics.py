"""指标仓(一期)API。"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_admin_user
from app.core.database import get_db_session
from app.models import AdminUser
from app.schemas.metrics import (
    MetricsCostDTO,
    MetricsDashboardDTO,
    MetricsDictionaryResponse,
    MetricsFunnelDTO,
    MetricsRetentionDTO,
)
from app.services.metrics_service import MetricsService

router = APIRouter(prefix="/api/v1/metrics", tags=["metrics"])


@router.get("/funnel", response_model=MetricsFunnelDTO)
async def get_funnel_metrics(
    _: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> MetricsFunnelDTO:
    return await MetricsService(session).get_funnel_metrics()


@router.get("/retention", response_model=MetricsRetentionDTO)
async def get_retention_metrics(
    _: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> MetricsRetentionDTO:
    return await MetricsService(session).get_retention_metrics()


@router.get("/cost", response_model=MetricsCostDTO)
async def get_cost_metrics(
    _: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> MetricsCostDTO:
    return await MetricsService(session).get_cost_metrics()


@router.get("/dictionary", response_model=MetricsDictionaryResponse)
async def get_metrics_dictionary(
    _: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> MetricsDictionaryResponse:
    items = await MetricsService(session).get_dictionary()
    return MetricsDictionaryResponse(items=items)


@router.get("/dashboard", response_model=MetricsDashboardDTO)
async def get_dashboard_snapshot(
    _: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> MetricsDashboardDTO:
    return await MetricsService(session).get_dashboard_snapshot()
