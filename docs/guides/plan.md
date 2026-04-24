# ToolWebsite 成熟 SaaS + Payload 中台执行清单（仓库可落地全完成版）

## Summary
1. 目标口径已锁定为“仓库可落地全完成”：完成当前代码库内可实现的 Q1 全量能力 + Q2 中可工程化落地部分；依赖外部商业/法务输入的项以文档规则、配置位、接口与审计链路先交付。
2. 产品架构固定为：Payload 仅负责内容与非核心运营配置；FastAPI 继续负责计费、额度账本、执行链路、鉴权主域。
3. 管理端路线固定为：统一后台聚合（Hub）+ 一期统一 SSO（JWT bridge + 自动建档）+ V1 范围“内容/运营/只读计费”。

## Implementation Changes
1. 阶段 A（先修基建，打通 CMS 可运行）
- 新增并补齐官方 Payload Next 集成结构（`payload-cms/src/payload.config.ts` + `src/app/(payload)/*` + collections schema），确保 `docker-compose` 的 `payload-cms` 服务可直接启动在 `3011`。
- 补齐 `payload-cms/README.md`（启动、环境变量、账号初始化、Webhook 配置、常见故障）。
- 对齐 `docker-compose.yml` 与 `docker-compose.dev.yml` 的挂载与入口，确保开发态和容器态一致。
- 验收：`/api/cms/health` 返回 200，`/[locale]/backoffice` 可进入统一后台，`/[locale]/studio` 自动重定向到 `backoffice`，`npm run cms:health` 全绿。

2. 阶段 B（内容模型与迁移闭环）
- 在 Payload 落实集合：`siteSettings/homePage/pricingPage/faqPage/blogsPage/toolLandingPage/blogPost/opsConfig`，强制本地化字段与 SEO 必填策略（至少 `en` 完整）。
- 固化 `toolLandingPage.toolSlug` 为 5 个公开图片工具枚举。
- 使用现有 seed 脚本完成一次性迁移，保证幂等 `_id` / upsert 策略。
- 验收：首页、定价、FAQ、Blogs 列表、Blog 详情、工具落地页均可由 CMS 发布驱动；CMS 异常时页面仍 200 且回退静态内容。

3. 阶段 C（统一后台 Hub + 一期 SSO）
- 新增统一后台入口（前端 Backoffice Shell），聚合模块为：内容管理、运营配置、计费只读看板。
- 实现 JWT bridge：业务登录态换取 CMS 会话；CMS 用户不存在时自动建档；最小权限映射（admin/editor/seo）。
- 后端扩展用户权限字段与审计字段（不改变现有工具执行主链）。
- 验收：同一账号单点进入后台后可直达 CMS；退出业务登录时 CMS 会话同步失效；权限不越权。

4. 阶段 D（计费链路补齐前台闭环）
- 前端接入 `checkout/portal/subscription`，完成“订阅 + 点数包”用户可见流程。
- 后端保持 `Subscription/CreditLedger/EntitlementSnapshot` 为单一事实源，补齐乱序 webhook、重放幂等、失败告警事件。
- 将执行扣费与账本对齐，保证每次扣费可追溯来源与余额变化。
- 验收：注册→购买→执行→扣费→账单查看全链路通；重复 webhook 不重复入账。

5. 阶段 E（安全基线与可靠性）
- 鉴权补齐 refresh token rotation、设备会话管理、关键操作审计日志。
- 接口层增加速率限制与基础防滥用策略（登录、结算、Webhook、高频执行端点）。
- 增加 SLO 指标与告警：执行成功率、支付成功率、CMS 发布生效时延、关键接口 P95。
- 验收：安全回归与压测通过；CMS 故障不影响核心工具执行。

6. 阶段 F（Q2 可落地能力）
- 运营深化：活动位、关键词集、重定向治理、内容实验开关（A/B 配置由 Payload opsConfig 驱动）。
- 数据增长：漏斗指标事件字典 + 看板接口落地（访客→注册→激活→付费→复购）。
- 合规准备：数据导出/删除流程、密钥轮换与审计保留策略文档化 + 后端接口预留。
- 验收：运营可独立发布活动与规则；增长看板可按周观察核心指标趋势。

## Public API / Interface / Type Changes
1. 前端与内容域
- 保持并完善 `POST /api/revalidate/cms`（签名校验 + 精准 tag revalidate）。
- 保持并完善 `GET /api/cms/health`（可观测 CMS 可达性与鉴权模式）。
- 保持 ` /[locale]/blogs/[slug] ` 与 sitemap 的 CMS 增量路径输出。

2. 计费域
- 固化 `POST /api/v1/billing/checkout`、`POST /api/v1/billing/portal`、`GET /api/v1/billing/subscription`、`POST /api/v1/billing/webhook/stripe`。
- 扩展读模型与类型：`Subscription`、`CreditLedger`、`EntitlementSnapshot`、`CmsOpsConfig`、后台只读计费 DTO。

3. 鉴权与后台域
- 新增 SSO bridge 接口（业务 JWT -> CMS session token）与用户自动建档接口。
- 扩展 `User` 权限字段与后台访问控制类型（RBAC 最小集）。

## Test Plan
1. 单元测试
- locale fallback、SEO 强校验、toolSlug 枚举、opsConfig 枚举、ledger 幂等键冲突与并发一致性。
2. 集成测试
- CMS 正常渲染与故障回退（页面 200）；Webhook 重放/乱序处理；SSO bridge 成功与越权失败。
3. E2E 测试
- 注册→试用→购买→执行→扣费→账单查看；CMS 发布博客后详情页与 sitemap 生效。
4. SEO 测试
- canonical/hreflang/metadata/OG/JSON-LD 按 locale 正确输出。
5. 回归门禁
- 每阶段合并前执行 `make check-p0`；阶段里程碑执行 `make check-p1`。

## 执行与实时更新机制（你要求的“持续更新直到完成”）
1. 启动执行后第 1 步在 `docs/payload-saas-accelerator-execution.md` 创建主清单（里程碑、任务状态、阻塞项、验收记录）。
2. 状态字段固定：`Not Started / In Progress / Blocked / Done`，每完成一个验收项立即更新该文档与时间戳。
3. 每个阶段结束写入“实际变更摘要 + 测试结果 + 回滚点 + 下一阶段入口条件”。
4. 未完成项不得跨阶段跳过；如遇外部依赖阻塞，必须在文档登记“阻塞原因、影响范围、临时降级方案”。

## Assumptions
1. 默认 Payload 自托管，端口 `3011`，并由 `PAYLOAD_BASE_URL` 驱动前端 Studio 与 CMS 数据读取。
2. 首期仍以个人账号体系为主，不引入团队租户复杂度。
3. SEO 角色默认可发布，不启审批流；通过版本与回滚控制风险。
4. “仓库可落地全完成”不包含必须由外部法务/财务团队提供最终文本的内容，但包含接口、流程与审计证据位实现。
