# AI 工具平台 PRD（完整稿）

## 1. 文档信息

- 文档名称：AI 工具平台产品需求文档（PRD）
- 文档版本：v1.0
- 文档状态：Draft for Review
- 更新时间：2026-04-23
- 适用范围：`frontend/`、`backend/`、`payload-cms/`、`litellm/`、`observability/`
- 对齐事实源：
  - `docs/architecture/overview.md`
  - `docs/architecture/data-flow.md`
  - `docs/architecture/api-contract.md`
  - `docs/exec-plans/active/unified-backoffice-seo-product-p0-p1.md`

---

## 2. 产品概述

AI 工具平台是一个以“图片任务生产闭环”为核心的 Web 产品。当前公开主能力聚焦 5 个图片工具，通过统一工作台完成上传、执行、结果审核与下载；同时提供后台统一治理能力（SEO、产品目录、运行配置）与计费/指标基础设施，支撑持续运营。

当前公开主工具：

1. `background-remover`
2. `image-upscaler`
3. `magic-eraser`
4. `change-background`
5. `watermark-remover`

`text-generator` 仅保留在后端作为兼容入口和文本/VLM/提示词辅助链路，不作为公开主能力展示。

---

## 3. 背景与问题

### 3.1 业务背景

- 图片生产任务存在高频、标准化、重复执行场景（抠图、放大、局部修复、换背景、去水印）。
- 传统重编辑器路径复杂、学习成本高、出图链路长，不适合轻量运营与中小团队高频处理。
- 需要一个可索引的产品前台 + 一个可执行的统一工作台 + 一个可治理的后台控制面。

### 3.2 当前关键问题

1. 公开前台与工作台必须统一在同一信息架构中，避免工具入口分散。
2. 图片执行链路需要“能力级供应商路由”而非单供应商硬绑定。
3. 运营配置（SEO、产品排序、运行参数）必须支持可审计、可发布、可回滚。
4. 需要闭环指标体系，能够持续回答转化、留存、成本与稳定性问题。

---

## 4. 产品目标与非目标

### 4.1 目标（Goals）

1. 建立“发现-执行-复用”闭环：用户从可索引页面进入，快速进入工作台并完成任务。
2. 提供稳定图片执行体验：统一 SSE 协议、统一错误语义、统一结果结构。
3. 建立后台治理系统：SEO、产品目录、运行配置支持草稿/发布/回滚与审计。
4. 建立经营可视化基础：漏斗、留存、成本、订阅与近期使用数据可查询。
5. 形成可运维工程闭环：类型/测试/契约/日志/健康检查具备明确门禁。

### 4.2 非目标（Non-goals）

1. 不做通用多图层设计器或 Photoshop 级编辑器。
2. 当前阶段不做多租户组织级权限系统重构。
3. 不将 `text-generator` 作为公开主产品能力重新营销。
4. 不在当前阶段扩展月度 BI 平台替代方案。

---

## 5. 目标用户与角色

### 5.1 终端用户（C 端与轻团队）

- 画像：电商运营、设计执行、内容团队成员、独立创作者。
- 目标：快速得到可用图，不关心复杂参数与底层模型细节。
- 成功标准：上传后能短路径拿到可下载结果，且知道失败时如何重试。

### 5.2 后台运营用户（Admin）

- 画像：内容运营、增长运营、产品运营、平台管理员。
- 目标：统一管理内容展示、SEO、产品排序、运行参数、基础审计。
- 成功标准：可在后台完成配置发布并追溯版本与操作者。

---

## 6. 产品范围（信息架构）

### 6.1 前台与工作台路由

- 首页：`/[locale]`
- 定价页：`/[locale]/pricing`
- 工具目录：`/[locale]/tools`
- 工具旧详情入口：`/[locale]/tools/[slug]`（统一重定向到工作台）
- 工作台：`/[locale]/workspace?tool={slug}`
- FAQ：`/[locale]/faq`
- 博客列表/详情：`/[locale]/blogs`、`/[locale]/blogs/[slug]`
- 登录/注册：`/[locale]/login`、`/[locale]/register`
- 后台入口：`/[locale]/backoffice`、`/[locale]/backoffice/login`
- 历史后台入口兼容：`/[locale]/studio -> /[locale]/backoffice`

### 6.2 多语言范围

当前启用语言：

1. `en`
2. `zh-CN`
3. `fr`
4. `es`

预留未启用：`ja`、`vi`。

---

## 7. 核心用户流程

### 7.1 公开用户主流程

1. 访问首页/工具目录了解能力与定价。
2. 选择工具后进入 `workspace`（URL 携带 `tool` 参数）。
3. 登录后上传图片，填写工具参数或提示词。
4. 发起执行，前端接收 SSE 流（`start/done/error`，文本链路可有 `delta`）。
5. 查看输出结果、耗时、供应商轨迹、用量信息，下载产物。
6. 在“使用记录”或后续任务中继续复用。

### 7.2 后台运营流程

1. 管理员登录 Backoffice。
2. 在 SEO 中心编辑并校验 metadata，发布或回滚。
3. 在产品中心调整展示状态与排序，发布生效。
4. 在运行配置中心调整 `primary/fallback`、超时、重试、成本护栏。
5. 在审计与指标面板追踪变更与效果。

---

## 8. 功能需求（FR）

## FR-1 统一工具目录与可发现性

1. 提供公开工具目录，仅展示 5 个公开图片工具。
2. 工具详情入口不做独立长页运营，统一导流至工作台。
3. 工具列表与详情支持后端拉取失败时的前端降级兜底。

验收口径：

1. `GET /api/v1/tools` 返回工具按 `sort_order` 排序。
2. `/tools/{slug}` 路由可用且重定向正确。
3. 目录在无后端可用时仍可渲染兜底卡片。

## FR-2 统一工作台执行体验

1. 工作台用单页壳层承载所有图片工具，`?tool=` 与页面状态双向同步。
2. 上传、参数、执行、结果、下载必须在一页可完成。
3. 支持以下执行反馈状态：默认、执行中、成功、失败、重试。
4. 结果区展示：
   - 输出资产
   - `latency_ms`
   - `usage`
   - `provider_trace`

验收口径：

1. 工具切换不会丢失 URL 与基础会话状态一致性。
2. SSE 终态后 `isStreaming=false` 且状态稳定可见。
3. 401 时自动清理失效登录态并给出重新登录指引。

## FR-3 五个图片工具能力定义

### FR-3.1 Background Remover

- 输入：`input_asset`（必填）
- 可选参数：`output_format`、`recognition_type`、`edge_processing`、`feather_strength`、`keep_original_size`
- 默认执行：`fal` 主路由
- 目标输出：透明/指定格式背景移除结果

### FR-3.2 Image Upscaler

- 输入：`input_asset`（必填）
- 可选参数：`scale`（当前公开 2x/4x）
- 默认执行：`fal` 主路由
- 目标输出：分辨率提升后的可下载图像

### FR-3.3 Magic Eraser

- 输入：`input_asset`（必填），`prompt`（建议），`mask_asset`（可选）
- 默认执行：`ByteDance`
- 目标输出：局部区域修复后的图像

### FR-3.4 Change Background

- 输入：`input_asset`（必填），`prompt`（可选）
- 可选参数：`background_style`
- 默认执行：`ByteDance`，支持 `fal` fallback
- 目标输出：主体保留、背景替换后的图像

### FR-3.5 Watermark Remover

- 输入：`input_asset`（必填）
- 默认执行：`ByteDance`，支持 `fal` fallback
- 目标输出：去水印后的图像

## FR-4 工具执行 API 与 SSE 契约

1. 公开执行接口：`POST /api/v1/tools/{slug}/execute`。
2. SSE 事件标准化为：
   - `start`
   - `delta`（文本链路）
   - `done`
   - `error`
3. 图片工具以 `done` 返回 `output_assets`、`usage`、`provider_trace`。
4. 错误信息对终端用户脱敏，不暴露原始供应商错误。

验收口径：

1. 所有公开工具共享同一请求/响应结构。
2. `done` 与 `error` 字段完整，前端无需分工具解析协议。
3. 回退链路仍满足统一事件契约。

## FR-5 供应商路由与辅助模型策略

1. 图片主链路能力级路由：
   - 背景移除、图像放大：`fal` 优先
   - 局部修复、换背景、去水印：`ByteDance` 优先
2. 文本/VLM/提示词辅助：`LiteLLM / OpenRouter`，不作为图片主执行入口。
3. 支持在运行配置中心对主备模型与策略做后台治理。

## FR-6 用户、鉴权与额度

1. 支持用户注册、登录、查看个人信息与使用历史。
2. 采用 JWT（workspace/admin scope）+ refresh token。
3. 执行前校验额度与工具输入合法性。

验收口径：

1. `POST /api/v1/auth/register|login` 可返回用户信息与 token。
2. `GET /api/v1/users/me`、`GET /api/v1/users/me/usage` 可稳定返回。

## FR-7 计费体系（Stripe）

1. 支持创建结账会话与订阅管理门户：
   - `subscription_pro`
   - `credit_pack_small`
2. 通过 webhook 处理订阅状态与点数包到账，保证幂等。
3. 同步写审计与账本。

验收口径：

1. `checkout session` 与 `portal session` 创建成功可跳转。
2. webhook 重复投递不重复记账。
3. 订阅快照可查询。

## FR-8 统一后台治理（Backoffice）

P0 范围要求三大中心可用：

1. SEO 中心：
   - 列表、详情、保存、发布、版本、回滚、校验、初始化导入
2. 产品中心：
   - 列表、详情、更新、批量排序、发布
3. 运行配置中心：
   - 列表、详情、保存、发布、版本、回滚

所有后台写操作要求：

1. 具备管理员鉴权
2. 具备审计记录
3. 具备版本快照能力

## FR-9 可观测性与排障

1. 所有请求注入 `request_id` 并响应 `X-Request-ID`。
2. 关键日志字段标准化：`event`、`level`、`request_id`、`status`、`latency_ms`。
3. 执行链路日志补齐：`tool_slug`、`provider`、`model`、`routing_mode`、`cost` 等。
4. 提供标准排障脚本：
   - `./scripts/check-health.sh`
   - `./scripts/query-logs.sh --level error --last 30m`

---

## 9. 非功能需求（NFR）

## NFR-1 工程质量门禁

1. 所有改动必须通过仓库级检查：`make check-p0`。
2. 涉及 UI/交互/跨层风险时通过：`make check-all`。
3. 前后端维持严格类型检查（Mypy strict / TS strict）。

## NFR-2 性能与体验

1. 公共工具目录与详情支持缓存与降级，降低首屏阻塞。
2. 工作台执行使用流式返回，避免长任务黑盒等待。
3. 大图上传需在前端给出明确格式/大小提示，失败可恢复。

## NFR-3 可用性与恢复

1. 主供应商失败时，允许工具按配置 fallback。
2. 所有失败必须可定位到请求 ID 与结构化日志。
3. 管理后台配置错误需支持版本回滚。

## NFR-4 安全与合规

1. 终端用户与后台管理员会话隔离（scope 区分）。
2. refresh token 仅存储哈希，不落明文。
3. 后端错误对终端脱敏，避免供应商敏感细节外泄。
4. 关键业务接口启用基础限流（登录、计费、webhook、执行）。

## NFR-5 国际化与 SEO

1. 启用语言的路由、文案、metadata 与 sitemap 保持一致。
2. 登录、注册、工作台默认 noindex。
3. 公共页面 SEO 字段支持后台结构化治理。

---

## 10. 数据与指标需求

## 10.1 核心指标定义（一期）

漏斗指标：

1. `visitors`
2. `registered`
3. `activated`
4. `paid`
5. `repurchased`

留存指标：

1. `day_1`
2. `day_7`
3. `day_30`

成本与稳定性：

1. `total_cost`
2. `average_cost_per_success`
3. `success_rate`
4. `total_requests`
5. `success_requests`

## 10.2 指标查询接口

- `GET /api/v1/metrics/funnel`
- `GET /api/v1/metrics/retention`
- `GET /api/v1/metrics/cost`
- `GET /api/v1/metrics/dictionary`
- `GET /api/v1/metrics/dashboard`

## 10.3 指标目标（业务目标值，非当前实测）

1. 注册到首次成功执行转化率持续提升（以月为周期追踪）。
2. 图片工具成功率维持高位并持续压降失败重试率。
3. 单次成功执行平均成本随路由优化逐步下降。

注：具体阈值需结合线上基线数据在运营评审后冻结。

---

## 11. 里程碑与发布计划

## 11.1 已完成基线

1. 五个公开图片工具上线并接入统一工作台。
2. 后台统一入口收口至 `backoffice`。
3. SEO/产品/运行配置 P0 主能力已进入可用状态并持续收尾。

## 11.2 近期里程碑（建议）

### M1：P0 收口（短期）

1. 完成数据回填与双写校验闭环。
2. 完成 E2E 回归与回滚演练沉淀。
3. 将 P0 执行计划从 `active` 迁移至 `completed`。

### M2：P1 增强（中期）

1. 媒体资产中心
2. 发布审批与定时发布
3. 重定向治理与冲突检测
4. SEO 问题看板

### M3：经营与稳定性优化（中期）

1. 供应商回退与成本护栏策略进一步后台化
2. 提升漏斗埋点完整度，补齐 visitor 真实口径
3. 完善异常场景模板化排障与告警规则

---

## 12. 风险、约束与缓解

1. 风险：历史 SEO 数据质量不齐，迁移可能出现脏数据。
   缓解：初始化导入 + 校验接口 + 非覆盖模式 + 人工修复窗口。
2. 风险：运行配置误操作可能影响生产执行质量。
   缓解：发布确认、版本化、回滚、审计追踪。
3. 风险：多供应商模型行为差异导致结果一致性波动。
   缓解：能力级路由、fallback 策略、样本评估与灰度发布。
4. 风险：指标口径不完整（如 visitor 仍待完善）影响经营判断。
   缓解：先统一字典与接口，再逐步补齐埋点源数据。

---

## 13. 验收标准（DoD）

## 13.1 产品验收

1. 五个公开图片工具从目录到执行结果形成闭环。
2. 用户能在单一工作台完成上传、执行、审核、下载。
3. 后台三大中心可独立完成发布与回滚操作。

## 13.2 技术验收

1. API 与 SSE 契约和文档一致。
2. 关键执行日志具备 request_id 可追踪性。
3. 根目录 `make check-p0` 通过。
4. 涉及 UI/跨层改动时 `make check-all` 通过。

## 13.3 运营验收

1. 指标面板可查询漏斗、留存、成本、订阅与近期行为。
2. SEO 与产品配置发布可追溯到操作者和版本。
3. 支持故障排查标准动作并可复现定位路径。

---

## 14. 开放问题（待产品/运营评审冻结）

1. Visitor 口径的真实采集方案与数据源落点。
2. 各套餐额度与功能差异是否与当前定价页文案完全一致。
3. 各工具 SLA 与可接受失败率阈值的正式对外承诺。
4. `text-generator` 在内部链路中的长期定位（仅兼容还是演进为辅助服务）。

---

## 15. 附录：关键接口清单（摘要）

公开用户：

1. `POST /api/v1/auth/register`
2. `POST /api/v1/auth/login`
3. `GET /api/v1/users/me`
4. `GET /api/v1/users/me/usage`
5. `GET /api/v1/tools`
6. `GET /api/v1/tools/{slug}`
7. `POST /api/v1/tools/{slug}/execute`
8. `POST /api/v1/billing/checkout`
9. `POST /api/v1/billing/portal`

后台治理：

1. `POST /api/v1/admin-auth/login`
2. `GET /api/v1/backoffice/overview`
3. `GET|PUT|POST /api/v1/backoffice/seo/*`
4. `GET|PATCH|POST /api/v1/backoffice/products*`
5. `GET|PUT|POST /api/v1/backoffice/runtime-configs/tools*`
6. `GET /api/v1/metrics/*`

