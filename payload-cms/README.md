# payload-cms（官方 Payload Admin 集成）

本目录已切换到 **官方 Payload + Next.js 集成模式**，用于提供：
- 官方后台管理入口（`/admin`、`/admin/login`）；
- 官方 REST API（`/api/{collection}`）；
- 与前端 `cms:seed` / `cms:health` 保持兼容的 collection slug 与查询方式。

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
- `PAYLOAD_SECRET`：Payload 服务密钥（生产环境必须替换）
- `PAYLOAD_DATABASE_URI`：SQLite 连接地址，默认 `file:./.data/payload.db`
- `PAYLOAD_ADMIN_EMAIL`：默认管理员邮箱（首次启动自动创建）
- `PAYLOAD_ADMIN_PASSWORD`：默认管理员密码（首次启动自动创建）
- `PAYLOAD_ADMIN_NAME`：默认管理员名称
- `PAYLOAD_ADMIN_ROLE`：默认管理员角色（`admin` / `editor`）
- `PAYLOAD_ADMIN_ACCOUNTS`：可选，JSON 数组形式的多管理员账号配置（优先级高于单账号）

示例：

```json
[
  {
    "email": "admin@toolwebsite.local",
    "password": "change-this-admin-password",
    "name": "Payload Admin",
    "role": "admin"
  }
]
```

## 3. 后台管理员登录

访问：

```bash
http://localhost:3011/admin/login
```

登录成功后进入：

```bash
http://localhost:3011/admin
```

说明：后台账号只存储在 Payload 的 `users` 集合中，与业务前台用户体系分离。

## 4. 初始化与内容迁移

在 `frontend/` 目录执行：

```bash
npm run cms:seed
```

脚本会按 upsert 策略写入以下集合：
- `site-settings`
- `home-pages`
- `pricing-pages`
- `faq-pages`
- `blogs-pages`
- `tool-landing-pages`
- `blog-posts`
- `ops-configs`

## 5. 健康检查

在 `frontend/` 目录执行：

```bash
npm run cms:health
```

也可直接检查服务：

```bash
curl http://localhost:3011/health
```

## 6. 常见故障

1. `cms:health` 提示 500/连接失败
- 检查 `PAYLOAD_BASE_URL` / `PAYLOAD_INTERNAL_BASE_URL` 是否可达。
- Docker 场景下建议前端服务端读取内网地址：`PAYLOAD_INTERNAL_BASE_URL=http://payload-cms:3011`。

2. `/admin/login` 无法登录
- 确认 `PAYLOAD_ADMIN_EMAIL` / `PAYLOAD_ADMIN_PASSWORD` 配置正确。
- 首次启动后会自动创建管理员；若已存在同邮箱账号，不会强制覆盖密码。

3. 数据丢失
- 默认 SQLite 文件在 `payload-cms/.data/payload.db`（或 docker volume `payload-data`）。
- 删除该文件后，内容数据与管理员账号会清空。
