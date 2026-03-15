# 前后端 API 契约

## 阶段声明

当前阶段已进入首版业务闭环：
- 已实现用户认证与用户信息接口。
- 已实现工具目录接口与 `text-generator` 流式执行接口。
- 默认模型为 `gpt-5.4`，模型不可用时严格失败（不自动降级）。

## 健康检查

- `GET /health`
- 200 响应：

```json
{
  "status": "ok"
}
```

## 业务接口

### Tools

- `GET /api/v1/tools`
- `GET /api/v1/tools/{slug}`
- `POST /api/v1/tools/{slug}/execute`（SSE）

`execute` 请求体（最小）：

```json
{
  "input": {
    "prompt": "Write a landing page headline"
  },
  "model": "gpt-5.4"
}
```

SSE 事件：
- `start`：`request_id/tool_slug/model/started_at`
- `delta`：`text/chunk_index`
- `done`：`usage(input_tokens/output_tokens/cost)/latency_ms/status`
- `error`：`code/message/request_id/status`

### Auth

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`

返回：

```json
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "user": {
    "id": "...",
    "email": "demo@example.com",
    "name": "Demo",
    "credits": 100,
    "plan": "free",
    "created_at": "2026-03-12T00:00:00Z"
  }
}
```

### Users

- `GET /api/v1/users/me`
- `GET /api/v1/users/me/usage`

## 日志契约（可观测性）

关键流程日志必须包含以下可检索字段：

- `event`
- `level`
- `request_id`
- `status`
- `latency_ms`

工具执行链路还应包含：

- `tool_slug`
