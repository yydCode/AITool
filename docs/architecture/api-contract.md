# 前后端 API 契约

## 阶段声明

当前阶段已进入图片工具首版业务闭环：
- 已实现用户认证与用户信息接口。
- 已实现工具目录接口、图片工具执行接口与 `text-generator` 兼容保留链路。
- 当前公开主能力聚焦 5 个图片工具：
  - `background-remover`
  - `image-upscaler`
  - `magic-eraser`
  - `change-background`
  - `watermark-remover`
- `text-generator` 仍保留在后端，用于兼容历史入口和文本辅助链路，但不再作为公开图片工具目录的核心展示对象。
- 图片执行采用“能力级路由”而不是“单一厂商路由”：
  - `fal` 优先承接背景移除、图像放大
  - `ByteDance` 优先承接局部修复、换背景、去水印
  - `OpenRouter / LiteLLM` 仅用于文本 / VLM / 提示词辅助，不作为图片主执行入口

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

#### `GET /api/v1/tools`

返回当前启用工具列表。每个工具至少包含：

```json
[
  {
    "slug": "background-remover",
    "name": "Background Remover",
    "description": "Remove backgrounds from portraits and product photos with clean subject edges.",
    "category": "image",
    "mode": "image",
    "is_active": true,
    "sort_order": 1
  }
]
```

#### `GET /api/v1/tools/{slug}`

返回工具详情，包含 `input_schema` 与默认模型：

```json
{
  "slug": "image-upscaler",
  "name": "Image Upscaler",
  "description": "Enhance low-resolution images for cleaner product shots, portraits, and detail crops.",
  "category": "image",
  "mode": "image",
  "is_active": true,
  "sort_order": 2,
  "default_model": "fal-ai/topaz/upscale/image",
  "input_schema": {
    "type": "object",
    "required": ["input_asset"],
    "properties": {
      "input_asset": { "type": "object" },
      "tool_options": {
        "type": "object",
        "properties": {
          "scale": { "type": "integer", "enum": [2, 4] }
        }
      }
    }
  }
}
```

#### `POST /api/v1/tools/{slug}/execute`

统一请求体：

```json
{
  "input": {
    "prompt": "Remove the coffee cup and rebuild the tabletop texture.",
    "negative_prompt": "",
    "input_asset": {
      "url": "data:image/png;base64,...",
      "mime_type": "image/png",
      "filename": "source.png",
      "width": 1200,
      "height": 1200,
      "size_bytes": 248552
    },
    "mask_asset": {
      "url": "data:image/png;base64,..."
    },
    "tool_options": {
      "scale": 2,
      "background_style": "studio",
      "output_format": "png"
    }
  },
  "model": "optional-provider-model-override"
}
```

字段说明：
- `prompt`：文本工具必填；图片编辑类工具按需填写。
- `negative_prompt`：可选，仅对支持的图片模型有意义。
- `input_asset`：图片主输入。图片工具至少要求 `prompt` 或 `input_asset` 其中之一，当前公开图片工具通常依赖 `input_asset`。
- `mask_asset`：可选遮罩，适用于局部修复等能力。
- `tool_options`：按工具透传的结构化选项，例如 `scale`、`background_style`、`output_format`。
- `model`：可选覆盖模型；默认使用工具配置中的 `default_model`。

### SSE 事件契约

所有工具统一使用 SSE 返回执行状态：
- `start`
- `delta`
- `done`
- `error`

#### `start`

```json
{
  "request_id": "req_123",
  "tool_slug": "background-remover",
  "model": "fal-ai/bria/background/remove",
  "started_at": "2026-03-17T08:00:00Z"
}
```

#### `delta`

仅文本工具使用：

```json
{
  "text": "Generated chunk",
  "chunk_index": 0
}
```

图片工具默认不会发送 `delta`，而是直接在 `done` 返回结果资源。

#### `done`

```json
{
  "usage": {
    "input_tokens": 0,
    "output_tokens": 0,
    "image_count": 1,
    "resolution": "1536x1536",
    "cost": 0.04
  },
  "latency_ms": 3210,
  "status": "success",
  "output_assets": [
    {
      "url": "https://cdn.example.com/result.png",
      "role": "output",
      "mime_type": "image/png",
      "filename": "result.png",
      "width": 1536,
      "height": 1536,
      "size_bytes": 482001
    }
  ],
  "provider_trace": {
    "provider": "fal",
    "provider_model": "fal-ai/bria/background/remove",
    "routing_mode": "primary"
  }
}
```

字段说明：
- `usage.input_tokens / output_tokens`：文本工具或提示词辅助链路使用。
- `usage.image_count`：图片结果数量。
- `usage.resolution`：输出分辨率摘要。
- `usage.cost`：统一成本字段。
- `output_assets`：图片输出资源列表；文本工具通常为空数组。
- `provider_trace.provider`：`bytedance | fal | openrouter`
- `provider_trace.routing_mode`：`primary | fallback | benchmark`

#### `error`

```json
{
  "code": "PROVIDER_ERROR",
  "message": "image execution failed",
  "request_id": "req_123",
  "status": "error"
}
```

约束：
- 终端用户不应直接看到原始供应商报错细节。
- 前端应将 `code` 和用户友好的 `message` 渲染为统一错误提示。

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

`GET /api/v1/users/me/usage` 返回结构：

```json
{
  "items": [
    {
      "id": "usage_123",
      "tool_slug": "magic-eraser",
      "provider": "bytedance",
      "model": "doubao-seedream-4-0-250828",
      "input_tokens": 54,
      "output_tokens": 0,
      "image_count": 1,
      "resolution": "1536x1536",
      "routing_mode": "primary",
      "cost": 0.08,
      "latency_ms": 4120,
      "status": "success",
      "request_id": "req_123",
      "created_at": "2026-03-17T08:00:00Z"
    }
  ],
  "total": 1
}
```

## Backoffice（P0 增量契约）

统一前缀：`/api/v1/backoffice`

### SEO 中心

- `GET /api/v1/backoffice/seo/entities`
- `GET /api/v1/backoffice/seo/entities/{entity_type}/{entity_id}`
- `PUT /api/v1/backoffice/seo/entities/{entity_type}/{entity_id}`
- `POST /api/v1/backoffice/seo/entities/{entity_type}/{entity_id}/publish`
- `GET /api/v1/backoffice/seo/entities/{entity_type}/{entity_id}/versions`
- `POST /api/v1/backoffice/seo/entities/{entity_type}/{entity_id}/rollback`
- `POST /api/v1/backoffice/seo/validate`
- `POST /api/v1/backoffice/seo/bootstrap`

写接口最小请求体示例（`PUT`）：

```json
{
  "locale": "en",
  "meta_title": "Home meta title",
  "meta_description": "This is a valid SEO description for home page entry.",
  "canonical_url": "https://example.com/",
  "robots_index": true,
  "robots_follow": true
}
```

初始化导入请求体示例（`POST /seo/bootstrap`）：

```json
{
  "overwrite": false
}
```

### 产品中心

- `GET /api/v1/backoffice/products`
- `GET /api/v1/backoffice/products/{tool_slug}`
- `PATCH /api/v1/backoffice/products/{tool_slug}`
- `POST /api/v1/backoffice/products/reorder`
- `POST /api/v1/backoffice/products/{tool_slug}/publish`

批量排序示例：

```json
{
  "items": [
    { "tool_slug": "background-remover", "sort_order": 1 },
    { "tool_slug": "image-upscaler", "sort_order": 2 }
  ]
}
```

### 运行配置中心

- `GET /api/v1/backoffice/runtime-configs/tools`
- `GET /api/v1/backoffice/runtime-configs/tools/{tool_slug}`
- `PUT /api/v1/backoffice/runtime-configs/tools/{tool_slug}`
- `POST /api/v1/backoffice/runtime-configs/tools/{tool_slug}/publish`
- `GET /api/v1/backoffice/runtime-configs/tools/{tool_slug}/versions`
- `POST /api/v1/backoffice/runtime-configs/tools/{tool_slug}/rollback`

写接口最小请求体示例（`PUT`）：

```json
{
  "primary_provider": "fal",
  "primary_model": "fal-ai/bria/background/remove",
  "fallback_provider": "fal",
  "fallback_model": "fal-ai/bria/background/remove",
  "timeout_seconds": 120,
  "retry_policy": { "max_attempts": 2 },
  "cost_guardrail": { "max_usd": 0.3 }
}
```

### Backoffice 错误码矩阵（P0）

- `400`：参数违反业务约束（例如禁用当前登录管理员）。
- `401`：后台会话失效或凭证缺失。
- `403`：后台账号未启用或无后台权限（当前仅区分普通用户与后台管理员）。
- `404`：实体不存在（SEO/product/runtime-config/version）。
- `409`：预留给后续并发写冲突（当前版本尚未启用乐观锁）。
- `422`：请求体结构合法但语义校验失败（如 SEO 校验、排序请求为空）。
- `502`：上游依赖异常（当前主要为 Payload 代理请求失败）。

## 供应商与路由约束

当前首发策略：
- `background-remover`
  - primary: `fal`
  - fallback: 无
- `image-upscaler`
  - primary: `fal`
  - fallback: 无
- `magic-eraser`
  - primary: `bytedance`
  - fallback: `fal`
- `change-background`
  - primary: `bytedance`
  - fallback: `fal`
- `watermark-remover`
  - primary: `bytedance`
  - fallback: `fal`
- `text-generator`
  - 走文本模型链路，保留给兼容入口与提示词辅助场景

## 日志契约（可观测性）

关键流程日志必须包含以下可检索字段：
- `event`
- `level`
- `request_id`
- `status`
- `latency_ms`

工具执行链路还应包含：
- `tool_slug`
- `provider`
- `model`
- `routing_mode`
- `image_count`
- `resolution`
- `cost`

## 验收关注点

- 图片工具公开页必须 SSR 可索引，执行区可在登录后触发真实任务。
- 同一工具在主供应商失败时，fallback 仍需返回统一的 `done` / `error` 结构。
- 每项图片能力的首轮评估样本不超过 5 张图片。
- `OpenRouter / LiteLLM` 仅用于文本 / VLM / 提示词辅助，不进入图片工具公开主执行链路。
