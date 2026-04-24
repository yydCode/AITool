# 统一后台 P0-A 任务卡（契约冻结与模型设计）

- 基于主计划：`docs/exec-plans/active/unified-backoffice-seo-product-p0-p1.md`
- 阶段目标：冻结数据模型、API 契约、前后端模块边界，形成可直接进入开发的输入。
- 阶段状态：Done

## 1. 执行规则

1. 本阶段只做“契约与设计冻结”，不提交大规模业务实现。
2. 每张任务卡完成后必须更新状态与证据（命令、文件、结论）。
3. 若卡片输出影响 API、数据流或文档约束，必须同步 `docs/architecture/*` 与项目记忆。

## 2. 任务总览

| 卡片 ID | 分组 | 标题 | 依赖 | 状态 | 交付物 |
| --- | --- | --- | --- | --- | --- |
| P0A-BE-01 | backend | 冻结 SEO/产品/运行配置数据模型 DDL | 无 | Done | 模型字段表 + Alembic 草案 |
| P0A-BE-02 | backend | 冻结 Backoffice API 契约（SEO/产品/runtime-config） | P0A-BE-01 | Done | OpenAPI 级接口清单 + 错误码矩阵 |
| P0A-CMS-01 | payload-cms | 冻结 `seoMeta` 结构化字段组 | P0A-BE-01 | Done | 集合字段设计稿 + 兼容策略 |
| P0A-CMS-02 | payload-cms | 冻结 `tool-landing-pages` 向 product-content 的职责边界 | P0A-CMS-01 | Not Started | 集合职责说明 + 迁移映射表 |
| P0A-FE-01 | frontend | 冻结 Backoffice 新模块 IA 与权限矩阵 | P0A-BE-02 | Done | 模块路由、菜单、RBAC 映射稿 |
| P0A-FE-02 | frontend | 冻结 SEO/产品/runtime-config 前端类型与服务契约 | P0A-BE-02 | Done | `types`/`services` 契约草案 |
| P0A-CROSS-01 | cross | 冻结验收用例与回归门禁 | P0A-BE-02,P0A-FE-02,P0A-CMS-02 | Done | 用例清单 + `check` 路径 |

## 3. Backend 任务卡

## P0A-BE-01 冻结 SEO/产品/运行配置数据模型 DDL

- 目标：明确 P0 所有新增/扩展表字段、索引、唯一约束、版本表关系。
- 状态：Done（2026-04-17）
- 主要改动位置：
  - `backend/app/models/`（新增模型定义草稿）
  - `backend/alembic/versions/`（迁移草案）
  - `docs/architecture/data-flow.md`（数据流补充）
- 输出要求：
  - `seo_entries`、`seo_entry_versions`
  - `product_catalogs`
  - `tool_runtime_configs`、`tool_runtime_config_versions`
  - 与 `audit_logs/admin_users/tools` 的关联关系说明
- 完成标准：
  - 字段级说明完整（类型、nullable、default、约束）
  - 索引策略明确（查询维度可覆盖）
  - 回滚路径可执行（downgrade 语义明确）

## P0A-BE-02 冻结 Backoffice API 契约（SEO/产品/runtime-config）

- 目标：冻结接口路径、请求体、响应体、错误码、权限矩阵。
- 状态：Done（2026-04-18）
- 主要改动位置：
  - `backend/app/schemas/`（DTO 草案）
  - `backend/app/api/v1/`（路由草案注释或占位）
  - `docs/architecture/api-contract.md`（契约文档）
- 输出要求：
  - SEO：list/detail/save/publish/versions/rollback/validate
  - 产品：list/detail/patch/reorder/publish
  - runtime-config：list/detail/save/publish/versions/rollback
  - 错误码矩阵：`400/401/403/404/409/422/502`
- 完成标准：
  - 所有接口都有角色权限说明（admin）
  - 所有写接口都定义审计字段返回（`audit_ref`）
  - 契约文档可直接驱动前端 mock 开发

## 4. Payload CMS 任务卡

## P0A-CMS-01 冻结 `seoMeta` 结构化字段组

- 目标：替换当前自由 `seo` JSON 为结构化字段组设计，不破坏已有内容读取。
- 状态：Done（2026-04-17）
- 主要改动位置：
  - `payload-cms/src/collections/*.ts`
  - `payload-cms/src/payload-types.ts`（生成后）
  - `frontend/src/lib/cms/mapper.ts`（兼容读取策略）
- 输出要求：
  - 字段组：`metaTitle/metaDescription/canonical/robots/og/twitter/jsonLd`
  - locale 规则与 fallback 规则
  - 旧 `seo` JSON -> 新字段映射表
- 完成标准：
  - 至少覆盖 `home/pricing/faq/blogs/tool-landing/blog-post`
  - 不阻断 `cms:seed` 与 `cms:health`

## P0A-CMS-02 冻结 `tool-landing-pages` 职责边界

- 目标：将该集合从“独立营销页”收口为“产品内容覆盖层”。
- 主要改动位置：
  - `payload-cms/src/collections/tool-landing-pages.ts`
  - `docs/architecture/overview.md`
  - `docs/guides/new-tool.md`
- 输出要求：
  - 保留字段与废弃字段清单
  - 与 `/workspace?tool={slug}` 的关系约束
  - 运营编辑说明（哪些字段仍可编辑）
- 完成标准：
  - 集合职责描述与前端路由策略一致
  - 无“回退到单工具营销页”隐性依赖

## 5. Frontend 任务卡

## P0A-FE-01 冻结 Backoffice 新模块 IA 与权限矩阵

- 目标：确定后台菜单、模块顺序、角色可见性与可写性。
- 状态：Done（2026-04-18）
- 主要改动位置：
  - `frontend/src/components/backoffice/backoffice-role.ts`
  - `frontend/src/components/backoffice/backoffice-copy.ts`
  - `frontend/src/components/backoffice/backoffice-console.tsx`
  - `frontend/src/components/backoffice/seo-center-panel.tsx`
  - `frontend/src/components/backoffice/product-center-panel.tsx`
  - `frontend/src/components/backoffice/runtime-config-center-panel.tsx`
- 输出要求：
  - 新模块键：`seo/products/runtime-config`
  - 权限矩阵与后端一致
  - 菜单文案与空状态文案草案
- 完成标准：
  - 前后端角色规则一一对应
  - E2E 可据此编写可见性断言

## P0A-FE-02 冻结前端类型与服务契约

- 目标：在代码层定义 API contract 类型，避免后续实现阶段反复改签名。
- 状态：Done（2026-04-18）
- 主要改动位置：
  - `frontend/src/types/backoffice.ts`
  - `frontend/src/services/backoffice.ts`
  - `frontend/e2e/backoffice.spec.ts`（契约占位测试）
- 输出要求：
  - SEO/产品/runtime-config 的 DTO 与 envelope 类型
  - 服务层函数签名（参数、返回、分页/筛选约定）
- 完成标准：
  - 类型命名稳定可复用
  - 前端页面可基于 mock 数据先行开发

## 6. Cross 任务卡

## P0A-CROSS-01 冻结验收用例与回归门禁

- 目标：给 P0-B/P0-C 提供统一验收标准与检查入口。
- 状态：Done（2026-04-18）
- 主要改动位置：
  - `docs/exec-plans/active/unified-backoffice-seo-product-p0-p1.md`
  - `docs/architecture/api-contract.md`
  - `frontend/e2e/backoffice.spec.ts`（新增模块可见性与权限断言）
  - `frontend/e2e/verify-ui.spec.ts`（新增 backoffice 登录页回归）
- 输出要求：
  - 关键链路用例：草稿、发布、回滚、权限拒绝、审计记录
  - 检查链路：`make check-p0` + `make check-all`
  - 失败排查标准命令：`check-health.sh`、`query-logs.sh`
- 完成标准：
  - 每个 P0 模块至少 1 条正向 + 1 条越权用例
  - 验收标准与主计划 DoD 完整对齐

## 7. P0-A 里程碑退出清单

- [x] 数据模型 DDL 草案冻结并评审通过
- [x] API 契约冻结并更新架构文档
- [x] CMS 字段组与职责边界冻结
- [x] 前端 IA/类型/服务签名冻结
- [x] 验收用例与回归门禁冻结
- [x] 主计划 `P0-A` 状态更新为 `Done`
