"""测试公共夹具。"""

import os
from collections.abc import AsyncGenerator, Generator

import pytest
import pytest_asyncio
from fastapi.testclient import TestClient

# 在加载应用前写入测试环境变量
os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///./test.db")
os.environ.setdefault("AUTO_CREATE_TABLES", "true")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret")
os.environ.setdefault("LITELLM_BASE_URL", "http://localhost:4000")
os.environ.setdefault("LITELLM_API_KEY", "test-key")
os.environ.setdefault("RESPONSES_API_URL", "")
os.environ.setdefault("RESPONSES_API_KEY", "")
os.environ.setdefault("IMAGE_PROMPT_HELPER_MODEL", "")
os.environ.setdefault("RATE_LIMIT_ENABLED", "false")
os.environ.setdefault("JOB_QUEUE_DRIVER", "memory")

from app.core.database import engine
from app.main import app
from app.models import Base
from app.services import ToolService, get_job_queue


@pytest_asyncio.fixture(autouse=True)
async def reset_database() -> AsyncGenerator[None, None]:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    await get_job_queue().clear()

    # 每个用例都保证存在默认工具
    from app.core.database import AsyncSessionLocal

    async with AsyncSessionLocal() as session:
        await ToolService(session).ensure_bootstrap_tools()

    yield


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    with TestClient(app) as test_client:
        yield test_client
