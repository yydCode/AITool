"""轻量限流中间件。"""

from __future__ import annotations

import time
from collections import defaultdict, deque
from dataclasses import dataclass

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import JSONResponse, Response
from starlette.types import ASGIApp

from app.config import settings


@dataclass(frozen=True)
class RateLimitRule:
    """定义某类接口的限流窗口规则。"""

    max_requests_per_minute: int


class InMemoryRateLimiter:
    """基于进程内存的滑动窗口限流器。"""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, key: str, max_requests: int) -> bool:
        now = time.time()
        cutoff = now - 60.0
        bucket = self._buckets[key]

        while bucket and bucket[0] < cutoff:
            bucket.popleft()

        if len(bucket) >= max_requests:
            return False

        bucket.append(now)
        return True


class RateLimitMiddleware(BaseHTTPMiddleware):
    """按接口类别执行基础防滥用限流。"""

    def __init__(self, app: ASGIApp) -> None:
        super().__init__(app)
        self._limiter = InMemoryRateLimiter()

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        if not settings.RATE_LIMIT_ENABLED:
            return await call_next(request)

        rule = self._resolve_rule(request.url.path)
        if rule is None:
            return await call_next(request)

        client_ip = request.client.host if request.client is not None else "unknown"
        key = f"{request.method}:{request.url.path}:{client_ip}"
        if not self._limiter.allow(key, rule.max_requests_per_minute):
            return JSONResponse(
                status_code=429,
                content={"detail": "rate limit exceeded, please retry later"},
                headers={"Retry-After": "60"},
            )

        return await call_next(request)

    @staticmethod
    def _resolve_rule(path: str) -> RateLimitRule | None:
        if path in {"/api/v1/auth/login", "/api/v1/auth/register"}:
            return RateLimitRule(max_requests_per_minute=settings.RATE_LIMIT_LOGIN_PER_MINUTE)

        if path in {"/api/v1/billing/checkout", "/api/v1/billing/portal"}:
            return RateLimitRule(max_requests_per_minute=settings.RATE_LIMIT_BILLING_PER_MINUTE)

        if path == "/api/v1/billing/webhook/stripe":
            return RateLimitRule(max_requests_per_minute=settings.RATE_LIMIT_WEBHOOK_PER_MINUTE)

        if path.endswith("/execute") and path.startswith("/api/v1/tools/"):
            return RateLimitRule(max_requests_per_minute=settings.RATE_LIMIT_EXECUTION_PER_MINUTE)

        return None
