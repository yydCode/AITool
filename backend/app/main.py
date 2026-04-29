"""AI 工具平台后端 FastAPI 入口。"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1 import router as api_v1_router
from app.config import settings
from app.core.database import AsyncSessionLocal, engine
from app.core.errors import validation_exception_handler_entrypoint
from app.core.middleware import RequestIdMiddleware
from app.core.rate_limit import RateLimitMiddleware
from app.logging_config import setup_logging
from app.models import Base
from app.services import CapabilityService, ToolService

setup_logging()


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    if settings.AUTO_CREATE_TABLES:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        await _seed_data(session)

    yield


async def _seed_data(session: AsyncSession) -> None:
    service = ToolService(session)
    await service.ensure_bootstrap_tools()
    await CapabilityService(session).ensure_bootstrap_capabilities()


app = FastAPI(
    title=settings.APP_NAME,
    description="AI 工具平台后端服务",
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(RequestIdMiddleware)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_v1_router)
app.add_exception_handler(RequestValidationError, validation_exception_handler_entrypoint)


@app.get("/health")
async def health_check() -> dict[str, str]:
    """健康检查端点。"""
    return {"status": "ok"}
