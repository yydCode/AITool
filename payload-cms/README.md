# payload-cms

本目录提供 Harness L2 阶段可直接运行的 CMS 服务，实现目标是：
- 保持与前端 `Payload` 数据读取接口兼容（`/api/{collection}`）；
- 支撑 `frontend/scripts/cms-health.ts` 与 `frontend/scripts/seed-payload-content.ts`；
- 提供 `/admin` 入口，承接 Studio 跳转与 SSO bridge。

## 1. 启动方式

在仓库根目录运行：

```bash
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up --build payload-cms
```

或在本目录直接运行：

```bash
npm install
npm run dev
```

默认端口：`3011`。

## 2. 关键环境变量

- `PAYLOAD_PORT`：服务端口，默认 `3011`
- `PAYLOAD_DATA_FILE`：JSON 持久化文件，默认 `.data/payload-cms-data.json`
- `PAYLOAD_API_KEY`：API key（为空时允许匿名请求）
- `PAYLOAD_SECRET`：Admin session 的兜底密钥
- `PAYLOAD_ADMIN_SESSION_SECRET`：Admin session 专用密钥（优先于 `PAYLOAD_SECRET`）
- `PAYLOAD_ADMIN_SSO_BRIDGE_SECRET`：后端 SSO bridge 共享密钥
- `PAYLOAD_PUBLIC_SERVER_URL`：对外可访问 URL（用于前端 Studio 跳转）
- `FRONTEND_PUBLIC_URL`：前端站点 URL（用于跨系统跳转提示）

## 3. 初始化与内容迁移

在 `frontend/` 目录执行：

```bash
npm run cms:seed
```

脚本会按 Upsert 策略写入以下集合：
- `site-settings`
- `home-pages`
- `pricing-pages`
- `faq-pages`
- `blogs-pages`
- `tool-landing-pages`
- `blog-posts`
- `ops-configs`

## 4. 健康检查

在 `frontend/` 目录执行：

```bash
npm run cms:health
```

通过标准：
- `GET /api/cms/health` 返回 200（前端聚合检查）
- `npm run cms:health` 全部 collection 返回 OK

## 5. Webhook 配置

前端重验证入口：

- `POST /api/revalidate/cms`

推荐配置：
- Header: `x-cms-signature`
- 签名算法: `HMAC-SHA256(rawBody)`
- 密钥: `CMS_REVALIDATE_SECRET`

请求体字段建议：
- `type` / `_type`
- `slug`
- `toolSlug`

## 6. 常见故障

1. `cms:health` 401/403
- 检查 `PAYLOAD_API_KEY` 与 `PAYLOAD_API_KEY_HEADER_MODE` 是否匹配。

2. `cms:seed` 报 `seo.title.en is required`
- 说明写入内容未满足 SEO 最低约束；请补齐 `seo` 的 `en` 字段。

3. `/[locale]/studio` 空白
- 当前默认走 redirect 模式，确认 `PAYLOAD_BASE_URL` 可达并且 `/admin` 可打开。

4. 数据丢失
- 当前持久化文件为 `payload-cms/.data/payload-cms-data.json`，删除后会重新初始化为空数据集。
