"""请求 ID 中间件: 注入 request_id 并记录请求日志。"""

import time
import uuid

import structlog
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

from app.core.i18n import resolve_locale

logger = structlog.get_logger()


class RequestIdMiddleware(BaseHTTPMiddleware):
    """为每个请求生成唯一 request_id 并绑定结构化日志。"""

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        request_id = str(uuid.uuid4())
        request.state.request_id = request_id
        request.state.locale = resolve_locale(
            preferred_locale=request.headers.get("x-locale"),
            accept_language=request.headers.get("accept-language"),
        )

        structlog.contextvars.clear_contextvars()
        structlog.contextvars.bind_contextvars(request_id=request_id, locale=request.state.locale)

        started_at = time.perf_counter()
        try:
            response = await call_next(request)
            status_code = response.status_code
        except Exception:
            latency_ms = int((time.perf_counter() - started_at) * 1000)
            logger.error(
                "http_request_completed",
                level="error",
                status="500",
                latency_ms=latency_ms,
                path=request.url.path,
                method=request.method,
            )
            raise

        latency_ms = int((time.perf_counter() - started_at) * 1000)
        logger.info(
            "http_request_completed",
            level="info",
            status=str(status_code),
            latency_ms=latency_ms,
            path=request.url.path,
            method=request.method,
        )
        response.headers["X-Request-ID"] = request_id
        return response
