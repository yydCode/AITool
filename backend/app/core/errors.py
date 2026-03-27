"""统一异常输出。"""

from __future__ import annotations

import structlog
from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.core.i18n import get_request_locale_from_state, translate_message

logger = structlog.get_logger()


async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    """
    将 FastAPI 默认的 422 明细收口成稳定, 可本地化的用户提示.

    设计意图:
    1. 前端不应该把底层校验器的英文原始错误直接展示给用户.
    2. 详细字段错误仍保留在日志里, 便于排错.
    """
    locale = get_request_locale_from_state(getattr(request.state, "locale", None))
    logger.warning(
        "request_validation_failed",
        level="warning",
        path=request.url.path,
        method=request.method,
        locale=locale,
        errors=exc.errors(),
    )
    return JSONResponse(
        status_code=422,
        content={
            "detail": translate_message("request_validation_failed", locale=locale),
        },
    )


async def validation_exception_handler_entrypoint(
    request: Request,
    exc: Exception,
) -> JSONResponse:
    """给 FastAPI 注册的入口适配器, 负责把通用 Exception 缩窄回校验异常。"""
    if not isinstance(exc, RequestValidationError):  # pragma: no cover - FastAPI 注册点安全兜底
        raise exc

    return await validation_exception_handler(request, exc)
