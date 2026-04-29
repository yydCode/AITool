# 前后端 API 契约

## 1. 阶段声明

当前公开图片主链路已经切换为 `capability + job`：

- 公开能力固定为 `generate / edit / repair`
- 图片执行统一走 `APIMart gpt-image-2`
- 前端只消费平台 `jobs` 与统一 `SSE`
- `POST /jobs` 只负责创建并排队，不在请求线程内直接执行图片任务
- 旧 `/api/v1/tools/*` 仍保留为迁移兼容接口，不再是公开主契约

## 2. 健康检查

- `GET /health`

```json
{
  "status": "ok"
}
```

## 3. 公开业务接口

### Capabilities

- `GET /api/v1/capabilities`
- `GET /api/v1/capabilities/{slug}`

### Legacy Tools Compatibility

以下旧接口仍保留，供存量页面和迁移过渡期使用：

- `GET /api/v1/tools`
- `GET /api/v1/tools/{slug}`
- `POST /api/v1/tools/{slug}/execute`

#### `GET /api/v1/capabilities`

```json
[
  {
    "slug": "generate",
    "name": "Generate",
    "description": "Generate ecommerce marketing images, scene shots, and product creatives from prompts or references.",
    "category": "image",
    "mode": "generate",
    "is_active": true,
    "sort_order": 1
  }
]
```

#### `GET /api/v1/capabilities/{slug}`

```json
{
  "slug": "repair",
  "name": "Repair",
  "description": "Repair or remove local regions with mask-guided editing for cleanup, inpainting, and overlay removal.",
  "category": "image",
  "mode": "repair",
  "is_active": true,
  "sort_order": 3,
  "default_model": "gpt-image-2-official",
  "input_schema": {
    "type": "object",
    "required": ["prompt", "input_asset", "mask_asset"]
  },
  "ui_schema": {
    "workspace_mode": "repair",
    "supports_mask": true
  }
}
```

### Jobs

- `POST /api/v1/jobs`
- `GET /api/v1/jobs/{job_id}`
- `GET /api/v1/jobs/{job_id}/events`（SSE）

#### `POST /api/v1/jobs`

```json
{
  "capability_slug": "edit",
  "input": {
    "prompt": "Change the background to a warm stone display with soft natural light.",
    "input_asset": {
      "url": "data:image/png;base64,...",
      "mime_type": "image/png",
      "filename": "source.png",
      "width": 1200,
      "height": 1200
    },
    "reference_assets": [],
    "tool_options": {
      "size": "1536x1024",
      "quality": "high",
      "edit_intent": "background"
    }
  }
}
```

返回：

```json
{
  "id": "job_123",
  "capability_slug": "edit",
  "status": "queued",
  "request_id": "req_123"
}
```

#### `GET /api/v1/jobs/{job_id}`

```json
{
  "id": "job_123",
  "capability_slug": "edit",
  "status": "done",
  "provider": "apimart",
  "provider_model": "gpt-image-2-official",
  "request_id": "req_123",
  "created_at": "2026-04-28T15:00:00+00:00",
  "completed_at": "2026-04-28T15:00:07+00:00",
  "latency_ms": 4210,
  "cost": 0.12,
  "error_code": null,
  "error_message": null,
  "output_assets": [
    {
      "url": "https://cdn.example.com/result.png",
      "role": "output",
      "mime_type": "image/png",
      "filename": "result.png",
      "width": 1536,
      "height": 1024
    }
  ]
}
```

### SSE 事件契约

统一事件：

- `start`
- `progress`
- `done`
- `error`

#### `start`

```json
{
  "job_id": "job_123",
  "capability_slug": "edit",
  "request_id": "req_123",
  "model": "gpt-image-2-official",
  "started_at": "2026-04-28T15:00:00+00:00"
}
```

#### `progress`

```json
{
  "job_id": "job_123",
  "capability_slug": "edit",
  "request_id": "req_123",
  "status": "running",
  "provider_task_id": "task_456"
}
```

约束：

- 前端只处理平台归一化状态：`queued / running / done / error`
- 不依赖供应商原始状态字符串
- SSE 流只转发平台状态，不承担供应商提交或轮询执行

#### `done`

```json
{
  "job_id": "job_123",
  "capability_slug": "edit",
  "usage": {
    "input_tokens": 0,
    "output_tokens": 0,
    "image_count": 1,
    "resolution": "1536x1024",
    "cost": 0.12
  },
  "latency_ms": 4210,
  "status": "success",
  "output_assets": [
    {
      "url": "https://cdn.example.com/result.png",
      "role": "output",
      "mime_type": "image/png",
      "filename": "result.png",
      "width": 1536,
      "height": 1024
    }
  ],
  "provider_trace": {
    "provider": "apimart",
    "provider_model": "gpt-image-2-official",
    "routing_mode": "primary"
  }
}
```

#### `error`

```json
{
  "job_id": "job_123",
  "capability_slug": "repair",
  "code": "IMAGE_PROVIDER_FAILED",
  "message": "The image provider failed to process this request.",
  "request_id": "req_123",
  "status": "error"
}
```

## 4. 账户接口

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/users/me`
- `GET /api/v1/users/me/history`
- `GET /api/v1/users/me/usage`

历史返回结构兼容旧 `tool_slug` 与新 `capability_slug`：

```json
{
  "items": [
    {
      "id": "job_123",
      "tool_slug": null,
      "capability_slug": "generate",
      "provider": "apimart",
      "model": "gpt-image-2-official",
      "input_tokens": 0,
      "output_tokens": 0,
      "image_count": 1,
      "resolution": "1536x1024",
      "routing_mode": "primary",
      "cost": 0.12,
      "latency_ms": 4210,
      "status": "done",
      "request_id": "req_123",
      "created_at": "2026-04-28T15:00:00Z"
    }
  ],
  "total": 1
}
```

## 5. 后台接口基线

后台治理目标围绕以下资源展开：

- `/api/v1/backoffice/capabilities`
- `/api/v1/backoffice/provider-configs`
- `/api/v1/backoffice/content/pages`
- `/api/v1/backoffice/seo/pages`

当前仓库中保留旧后台治理接口作为迁移兼容层；新产品语义以 capability/provider/content/seo 四类资源为准。

## 6. 错误语义

- `400`：能力级输入校验失败，例如 `repair` 缺少 `mask_asset`
- `401`：未登录或 token 失效
- `404`：能力或任务不存在
- `429`：触发限流
- `503`：供应商不可用或运行配置未激活

## 7. 当前正式约束

- 图片主执行统一走 `APIMart GPT-Image-2`
- 首版公开能力不包含透明底抠图
- `LiteLLM / OpenRouter` 不再属于图片主执行链路
