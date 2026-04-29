# 数据流说明

本文档描述当前 `capability + job` 图片主链路，以及账户、计费和可观测性链路。

## 1. 公开图片执行链路

1. 前端通过 `GET /api/v1/capabilities` 与 `GET /api/v1/capabilities/{slug}` 拉取公开能力组和输入 schema。
2. 用户在 `/workspace` 选择 `generate / edit / repair` 之一。
3. 未登录用户通过 `POST /api/v1/auth/login` 或 `POST /api/v1/auth/register` 获取 JWT。
4. 前端调用 `POST /api/v1/jobs` 创建平台任务。
5. `backend-api` 完成鉴权、额度检查、输入校验与参数标准化，写入 `jobs(status=queued)`，并把 `job_id` 推入 Redis 队列。
6. 前端订阅 `GET /api/v1/jobs/{job_id}/events`。
7. `backend-worker` 消费 Redis 队列中的 `job_id`。
8. `backend-worker` 将任务提交到 `APIMart /images/generations`，保存 `provider_task_id`。
9. `backend-worker` 轮询 `APIMart /tasks/{task_id}`，并把供应商状态映射为统一状态：
   - `start`
   - `progress`
   - `done`
   - `error`
10. 成功后 `backend-worker` 记录输出资源、成本、耗时和账本扣费。
11. `backend-api` 的 SSE 流只轮询数据库状态并转发统一事件，不在请求线程里执行供应商任务。
12. 失败时后端写入 `jobs.error_code / error_message`，前端只看到平台归一化错误。

## 2. 三类能力的输入边界

- `generate`
  - `prompt` 必填
  - `input_asset` 可选
  - `reference_assets` 可选
- `edit`
  - `prompt` 必填
  - `input_asset` 必填
  - `mask_asset` 可选
- `repair`
  - `prompt` 必填
  - `input_asset` 必填
  - `mask_asset` 必填

## 3. 账户与历史链路

1. 登录用户通过 `GET /api/v1/users/me` 读取账户信息和积分余额。
2. 登录用户通过 `GET /api/v1/users/me/history` 或 `GET /api/v1/users/me/usage` 读取最近任务。
3. 历史记录优先展示新 `jobs`，同时兼容旧 `usage_logs`。
4. 账户页以能力名、状态、耗时、成本和创建时间组织最近执行记录。

## 4. 计费链路

1. 任务创建阶段只做额度预检查，不立即扣费。
2. 任务完成后由后端统一写入积分账本。
3. `Stripe` 负责订阅和充值回调，同步更新用户余额和订阅快照。

## 5. 可观测与恢复链路

1. 请求中间件统一注入 `request_id`。
2. `backend-worker` 与 `backend-api` 都必须写同一套结构化日志字段，保证跨进程任务可追踪。
3. `jobs` 主链路日志至少包含：
   - `request_id`
   - `job_id`
   - `capability_slug`
   - `provider`
   - `provider_task_id`
   - `status`
   - `latency_ms`
   - `cost`
4. 运行时排障优先使用：
   - `./scripts/check-health.sh`
   - `./scripts/query-logs.sh --level error --last 30m`
5. 修复后必须重新执行 `make check-p0`，跨层 UI 风险再执行 `make check-all`
