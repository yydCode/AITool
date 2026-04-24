# 数据流说明

本文档描述当前图片主链路、文本辅助链路、开发反馈链路与运行时恢复链路。

## 业务执行链路（公开图片工具）

1. 前端通过 `POST /api/v1/auth/login` 获取 JWT。
2. 前端调用 `GET /api/v1/tools` 与 `GET /api/v1/tools/{slug}` 拉取工具目录、详情与输入 schema。
3. 用户在工作台上传图片、填写可选 prompt / mask / `tool_options`，前端调用 `POST /api/v1/tools/{slug}/execute`。
4. 后端校验用户、输入资产、额度与工具配置；失败时直接返回 SSE `error`。
5. 后端根据工具能力决定主执行供应商：
   - 背景移除、图像放大优先走 `fal`
   - 局部修复、换背景、去水印优先走 `ByteDance`
   - 文本 / VLM / 提示词辅助可调用 `LiteLLM / OpenRouter`
6. 执行开始时返回 SSE `start`，图片工具通常在完成时直接通过 `done` 返回 `output_assets` 与 `provider_trace`。
7. 后端记录 usage、成本、延迟、供应商轨迹与额度扣减，前端展示结果资源、耗时和错误状态。

## 业务执行链路（文本辅助 / 兼容链路）

1. 前端或后端内部链路调用 `text-generator` 或其他文本辅助能力。
2. 后端通过 LiteLLM 发起流式请求，持续转发 SSE `delta`。
3. 完成后返回 `done`，并记录 token usage、成本与请求链路日志。

## 后台治理链路（统一后台 P0 增量）

1. 运营在 Backoffice 统一入口维护三类核心配置：
   - SEO 条目（`seo_entries` + `seo_entry_versions`）
   - 产品目录（`product_catalogs`）
   - 工具运行配置（`tool_runtime_configs` + `tool_runtime_config_versions`）
2. 发布动作统一沉淀审计字段（`updated_by/published_by/published_at`）并写入版本快照表。
3. 前台营销页面优先读取 CMS 结构化 `seoMeta`，保持对历史 `seo` 字段的兼容回退。
4. 运行配置发布后由后端服务层按 `tool_slug` 加载最新有效配置，继续遵循能力级供应商路由策略。

## 开发反馈链路

1. 工程变更进入仓库后，优先执行 `make check-p0`。
2. P0 覆盖：前端类型/Lint/i18n/单测、后端 Ruff/Mypy/Pytest、文档引用校验、契约一致性校验。
3. 涉及 UI、交互或跨层风险时，再执行 `make check-p1` 或 `make check-all`，覆盖 Playwright UI 自动验证。
4. 跨层或长周期任务应在 `docs/exec-plans/` 建立计划文档，记录状态、阻塞与验收。

## 运行时可观测与恢复链路

1. 请求中间件注入 `request_id`，并写入响应头 `X-Request-ID`。
2. 后端输出结构化日志字段，如 `event`、`level`、`request_id`、`tool_slug`、`provider`、`status`、`latency_ms`。
3. Promtail 采集日志到 Loki，Grafana 聚合可视化。
4. 排障优先使用：
   - `./scripts/check-health.sh`
   - `./scripts/query-logs.sh --level error --last 30m`
   - `./scripts/query-logs.sh --tool <slug> --last 30m`
   - `./scripts/query-logs.sh --request-id <id>`
5. 根因确认后再回到对应层实现修复，并重新执行 `make check-p0` 或 `make check-all` 完成闭环。
