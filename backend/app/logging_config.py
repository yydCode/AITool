"""结构化日志配置 — JSON 格式, Codex 可机器解析"""

from __future__ import annotations

import logging
import sys
from typing import TYPE_CHECKING

import structlog

from app.config import settings

if TYPE_CHECKING:
    from structlog.typing import Processor


def setup_logging() -> None:
    """初始化结构化日志"""
    # 根据环境选择渲染器
    renderer: Processor
    if settings.LOG_FORMAT == "json":
        renderer = structlog.processors.JSONRenderer()
    else:
        renderer = structlog.dev.ConsoleRenderer(colors=True)

    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            renderer,
        ],
        wrapper_class=structlog.make_filtering_bound_logger(logging.INFO),
        logger_factory=structlog.PrintLoggerFactory(file=sys.stdout),
    )
