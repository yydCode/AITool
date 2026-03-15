# 数据流说明

本文档描述当前 Harness L2 首版业务闭环的数据流与反馈流。

## 业务执行链路（text-generator）

1. 前端调用 `POST /api/v1/auth/login` 获取 JWT。
2. 前端携带 Bearer Token 调用 `POST /api/v1/tools/text-generator/execute`。
3. 后端校验用户与额度；额度不足直接返回 SSE `error` 事件。
4. 后端通过 LiteLLM 流式调用 `gpt-5.4`，实时转发 SSE `delta`。
5. 结束后后端记录 usage、扣减 credits，返回 SSE `done` 事件。
6. 前端聚合流式文本并展示输出、耗时和错误状态。

## 开发反馈链路

1. 工程变更进入仓库后，优先执行 `make check-p0`。
2. P0 覆盖：前端类型/Lint/单测、后端 Ruff/Mypy/Pytest/Alembic、文档链接校验、契约一致性校验。
3. P0 通过后执行 `make check-p1`，覆盖 UI 自动验证与扩展回归检查。
4. CI 执行同样分层流程：`p0-checks` 阻断，`p1-checks` 非阻断并自动创建修复任务。

## 运行时可观测链路

1. 请求中间件注入 `request_id`，并写入响应头 `X-Request-ID`。
2. 后端输出结构化日志字段：`event`、`level`、`request_id`、`status`、`latency_ms`、`tool_slug`。
3. Promtail 采集日志到 Loki，Grafana 用于聚合可视化。
4. 排障通过 `scripts/query-logs.sh` 按级别、工具、请求 ID 回溯。
