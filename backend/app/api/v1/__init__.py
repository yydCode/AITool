"""v1 API 汇总。"""

from fastapi import APIRouter

from app.api.v1.admin_auth import router as admin_auth_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.auth import router as auth_router
from app.api.v1.backoffice import router as backoffice_router
from app.api.v1.billing import router as billing_router
from app.api.v1.capabilities import router as capabilities_router
from app.api.v1.cms import router as cms_router
from app.api.v1.compliance import router as compliance_router
from app.api.v1.jobs import router as jobs_router
from app.api.v1.metrics import router as metrics_router
from app.api.v1.public_assets import router as public_assets_router
from app.api.v1.tools import router as tools_router
from app.api.v1.users import router as users_router

router = APIRouter()
router.include_router(public_assets_router)
router.include_router(auth_router)
router.include_router(admin_auth_router)
router.include_router(billing_router)
router.include_router(cms_router)
router.include_router(analytics_router)
router.include_router(metrics_router)
router.include_router(compliance_router)
router.include_router(users_router)
router.include_router(capabilities_router)
router.include_router(jobs_router)
router.include_router(tools_router)
router.include_router(backoffice_router)
