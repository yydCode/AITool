#!/usr/bin/env python
"""后台 job worker 启动入口。"""

from __future__ import annotations

import asyncio

from app.logging_config import setup_logging
from app.services.job_worker_service import run_job_worker_forever


def main() -> None:
    setup_logging()
    asyncio.run(run_job_worker_forever())


if __name__ == "__main__":
    main()
