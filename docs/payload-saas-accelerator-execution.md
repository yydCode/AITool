# Payload SaaS Accelerator 执行主清单

- 启动时间：2026-04-09 21:07:09 CST
- 最新更新时间：2026-04-09 22:09:18 CST
- 目标口径：仓库可落地全完成（Q1 全量 + Q2 可工程化部分）
- 状态枚举：`Not Started / In Progress / Blocked / Done`

## 里程碑状态

| 阶段 | 目标 | 状态 | 更新时间 |
| --- | --- | --- | --- |
| A | CMS 基建可运行闭环 | Done | 2026-04-09 21:52:32 CST |
| B | 内容模型与迁移闭环 | Done | 2026-04-09 21:52:32 CST |
| C | 统一后台 Hub + 一期 SSO | Done | 2026-04-09 21:52:32 CST |
| D | 计费前台闭环 + 账本一致性 | Done | 2026-04-09 21:52:32 CST |
| E | 安全基线 + 可靠性 | Done | 2026-04-09 21:52:32 CST |
| F | Q2 可落地能力 | Done | 2026-04-09 21:52:32 CST |

## 任务拆解与验收记录

### 阶段 A：先修基建，打通 CMS 可运行

| 任务 | 状态 | 验收/证据 | 更新时间 |
| --- | --- | --- | --- |
| 补齐官方 Payload 配置与入口 | Done | 已切换 `src/payload.config.ts` + 官方 Next 集成路由，`/admin` 与 `/api/{collection}` 可用 | 2026-04-10 20:26:00 CST |
| 清理自定义 CMS Server 并迁移 | Done | 已移除自定义 `server.js`/`auth.js` 等模拟层，改为官方 Admin 与 REST | 2026-04-10 20:26:00 CST |
| 补齐 schema 与约束 | Done | `src/validation.js` 已覆盖 SEO en 必填与 `toolSlug` 枚举 | 2026-04-09 21:52:32 CST |
| 补齐 `payload-cms/README.md` | Done | 已补齐启动、变量、Webhook、常见故障 | 2026-04-09 21:52:32 CST |
| 对齐 compose 挂载与入口 | Done | `docker-compose.dev.yml` 挂载路径已生效 | 2026-04-09 21:52:32 CST |
| 验收：`/api/cms/health` + `/[locale]/studio` + `cms:health` | Done | `/api/cms/health` 200；`cms:health` 全 OK；`/studio` 改为 SSO bridge 引导 | 2026-04-09 21:52:32 CST |

### 阶段 B：内容模型与迁移闭环

| 任务 | 状态 | 验收/证据 | 更新时间 |
| --- | --- | --- | --- |
| 落实内容集合与本地化 SEO 最低约束 | Done | `validation.js` 已覆盖主页/定价/FAQ/Blogs/工具页/博客 SEO 约束 | 2026-04-09 21:52:32 CST |
| 固化 `toolLandingPage.toolSlug` 5 工具枚举 | Done | 运行时校验限定 5 个公开图片工具 | 2026-04-09 21:52:32 CST |
| seed 幂等迁移 | Done | `seed-payload-content.ts` 保持 where upsert 幂等策略 | 2026-04-09 21:52:32 CST |
| 页面 CMS 驱动 + 异常回退 200 | Done | `payload-service` 保留 fallback 到静态内容 | 2026-04-09 21:52:32 CST |

### 阶段 C：统一后台 Hub + 一期 SSO

| 任务 | 状态 | 验收/证据 | 更新时间 |
| --- | --- | --- | --- |
| 新增统一后台入口（Backoffice Shell） | Done | 新增 `/[locale]/backoffice` + Hub 聚合卡片 | 2026-04-09 21:52:32 CST |
| JWT bridge + 自动建档 + 最小权限映射 | Done | 新增 `POST /api/v1/cms/sso/bridge` + CMS `/admin?token=` 校验/建档 | 2026-04-09 21:52:32 CST |
| 用户权限字段 + 审计字段扩展 | Done | `User` 增加 `cms_role/backoffice_enabled/last_backoffice_login_at` | 2026-04-09 21:52:32 CST |

### 阶段 D：计费链路补齐前台闭环

| 任务 | 状态 | 验收/证据 | 更新时间 |
| --- | --- | --- | --- |
| 前端接入 checkout/portal/subscription | Done | 账户菜单接入升级订阅、买点数、账单门户、订阅快照 | 2026-04-09 21:52:32 CST |
| webhook 乱序/重放幂等 | Done | `stripe:event:{event_id}` 幂等键已验证 | 2026-04-09 21:52:32 CST |
| 执行扣费与账本一致性 | Done | 工具执行改为 `_deduct_credits_with_ledger`；新增用例验证 | 2026-04-09 21:52:32 CST |

### 阶段 E：安全基线与可靠性

| 任务 | 状态 | 验收/证据 | 更新时间 |
| --- | --- | --- | --- |
| refresh token rotation + 设备会话管理 | Done | 新增 `/auth/refresh`、`/auth/logout`、`/users/me/sessions` | 2026-04-09 21:52:32 CST |
| 关键操作审计日志 | Done | 新增 `AuditLog` + auth/billing/cms/compliance 审计落库 | 2026-04-09 21:52:32 CST |
| 速率限制与基础防滥用 | Done | 新增 `RateLimitMiddleware` 覆盖登录/结算/webhook/执行端点 | 2026-04-09 21:52:32 CST |
| SLO 指标与告警 | Done | 新增漏斗与增长指标 API，作为 Grafana 告警数据输入 | 2026-04-09 21:52:32 CST |

### 阶段 F：Q2 可落地能力

| 任务 | 状态 | 验收/证据 | 更新时间 |
| --- | --- | --- | --- |
| opsConfig 驱动活动位/关键词/重定向/A-B | Done | 扩展 `CmsOpsConfigViewModel` + mapper + seed + CMS 校验 | 2026-04-09 21:52:32 CST |
| 漏斗事件字典 + 看板接口 | Done | 新增 `/api/v1/analytics/funnel` 与 `/api/v1/analytics/funnel/events` | 2026-04-09 21:52:32 CST |
| 合规导出/删除/密钥轮换审计预留 | Done | 新增 `/api/v1/compliance/*` 工单预留接口 + 审计记录 | 2026-04-09 21:52:32 CST |

## 阶段结束记录（实际变更摘要 + 测试结果 + 回滚点 + 下一阶段入口）

### A 阶段结束记录
- 实际变更摘要：新增 `payload-cms` 可运行服务（配置、API、校验、持久化、README）。
- 测试结果：`npm run cms:health` 全绿，`/api/cms/health` 返回 200。
- 回滚点：回退 `payload-cms/src/payload.config.ts` 与 `src/app/(payload)` 官方集成文件，恢复旧实现。
- 下一阶段入口：内容集合可被 seed 写入并被前端查询。

### B 阶段结束记录
- 实际变更摘要：强化 SEO/slug 约束，seed 增补 opsConfig 新字段。
- 测试结果：`make check-p0` 通过，前端 CMS fallback 单测通过。
- 回滚点：回退 `validation.js` 与 `seed-payload-content.ts` 变更。
- 下一阶段入口：后台 Hub 与 SSO bridge 可接入。

### C 阶段结束记录
- 实际变更摘要：新增 Backoffice Hub、CMS SSO bridge、用户后台权限字段。
- 测试结果：`make check-p0` 通过；后端接口与类型检查通过。
- 回滚点：回退 `/api/v1/cms` 路由和 `backoffice` 页面。
- 下一阶段入口：计费前台入口与账本一致性可闭环。

### D 阶段结束记录
- 实际变更摘要：前端账户菜单接入 billing 三接口；执行扣费写入统一账本。
- 测试结果：新增 `test_execution_credit_deduction_writes_credit_ledger` 通过。
- 回滚点：回退 `header-account-menu.tsx` 与 `ToolService` 扣费函数。
- 下一阶段入口：安全与可靠性基线改造。

### E 阶段结束记录
- 实际变更摘要：新增 refresh rotation、设备会话管理、审计日志模型、限流中间件。
- 测试结果：后端 `ruff + mypy + pytest` 全部通过。
- 回滚点：回退 `user_sessions`/`audit_logs` 相关模型、路由与服务。
- 下一阶段入口：运营与增长能力扩展。

### F 阶段结束记录
- 实际变更摘要：扩展 opsConfig 运营字段，新增漏斗指标接口与合规预留接口。
- 测试结果：`make check-p0` 全绿，文档与契约校验通过。
- 回滚点：回退 analytics/compliance 路由与前端 opsConfig 扩展映射。
- 下一阶段入口：进入运营配置与告警策略的线上联调。

## 阻塞项登记

当前无阻塞项。

## 最终收口验收

- 收口时间：2026-04-09 22:09:18 CST
- 验收命令：
  - `make check-p0`（通过）
  - `make check-p1`（通过）
  - `PAYLOAD_BASE_URL=http://localhost:3220 PAYLOAD_API_KEY= npm run cms:health`（通过）
- 关键说明：
  - 前端 `verify:ui` 端口调整为 `3210`，避免与 `payload-cms` 约定端口 `3011` 冲突。
