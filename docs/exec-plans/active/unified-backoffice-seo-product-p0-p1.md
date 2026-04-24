# 统一后台管理系统 P0/P1 实施路线图（SEO + 产品管理）

- 创建时间：2026-04-17
- 当前状态：In Progress
- 目标版本：`v0.3.x`（P0）/ `v0.4.x`（P1）
- 适用范围：`frontend`、`backend`、`payload-cms`、`docs`

## 1. 背景与目标

当前仓库已经具备 Backoffice 基础能力（独立后台认证、内容中心、运营配置、审计、权限、计费看板），但 SEO 编辑与产品管理仍分散在多个入口与非结构化字段中。  
本计划目标是落地“一套统一后台”：

1. SEO 编辑与产品管理在同一控制台完成。
2. 后台账号、权限、审计、发布流程一致。
3. 数据模型与 API 有明确契约，支持持续扩展。

## 2. 当前基线（2026-04-17）

### 2.1 已具备能力（可复用）

1. 后台认证与 RBAC：
   - `POST /api/v1/admin-auth/login|refresh|logout`
   - `GET /api/v1/admin-auth/session`
2. Backoffice 聚合接口：
   - `/api/v1/backoffice/overview|content|ops-config|billing-analytics|audit|access`
3. 内容版本与审计链路：
   - 内容草稿、发布、回滚、审计日志已可用。
4. CMS 官方管理端可运行：
   - `payload-cms` 官方 `/admin` 与集合模型。

### 2.2 主要缺口（本计划覆盖）

1. SEO 字段以 JSON 为主，缺结构化编辑与质量校验。
2. 产品管理缺统一实体（工具展示信息、上架状态、排序、入口策略）。
3. 工具运行配置（provider/model/fallback）缺后台治理入口。
4. `/tools/{slug}` 历史路径已收口到工作台，但配套模型与后台操作流还未统一治理。

## 3. 范围与非目标

### 3.1 P0 范围（必须交付）

1. 统一后台内新增“SEO 中心 + 产品中心”。
2. 结构化 SEO 数据模型与校验规则落地。
3. 产品目录管理（上架、排序、可见性、入口路由策略）落地。
4. 工具运行配置后台化（至少覆盖 5 个公开图片工具）。
5. API 契约、E2E 回归、审计落库、文档同步完成。

### 3.2 P1 范围（增强交付）

1. 媒体资产中心（图片/OG 资源管理与引用关系）。
2. 发布审批与定时发布能力。
3. 重定向治理可视化与冲突检测。
4. SEO 质量看板与问题工单化。

### 3.3 非目标（当前不做）

1. 多租户/组织级权限体系重构。
2. 全量 BI 平台替换（仅做后台可用看板与指标接口）。
3. 将所有营销配置都迁移为强结构化字段（优先核心 SEO/产品域）。

## 4. 阶段计划与状态

| 阶段 | 目标 | 状态 | 退出条件 |
| --- | --- | --- | --- |
| P0-A | 契约冻结与模型设计 | Done | 数据模型 + API 清单评审通过 |
| P0-B | 后端与 CMS 模型落地 | In Progress | 迁移完成，`make check-p0` 通过 |
| P0-C | 前端后台 UI 与联调 | In Progress | E2E 覆盖关键操作链路 |
| P0-D | 发布与回滚预案 | Not Started | 生产开关与回滚步骤文档化 |
| P1-A | 媒体中心与 SEO QA 自动化 | Not Started | 质量校验可视化可用 |
| P1-B | 审批/定时发布/重定向治理 | Not Started | 发布流程可控且可审计 |

## 5. P0 交付清单（可执行）

### 5.1 统一后台信息架构

1. 新增模块：`seo`、`products`、`runtime-config`.
2. 保留并复用模块：`overview`、`content`、`ops`、`audit`、`access`.
3. 角色权限：
   - 当前仅保留 `admin`（后台管理员）与普通前台用户两类身份；
   - `admin` 可访问统一后台模块并执行后台写操作；
   - 非管理员不允许访问后台管理链路。

### 5.2 SEO 结构化能力

1. SEO 字段收口为结构化对象（非自由 JSON）。
2. 校验规则：
   - `meta_title` 长度、`meta_description` 长度、`canonical` 格式、`robots` 合法值。
   - `hreflang` 与 locale 一致性校验。
3. 支持预览：
   - SERP 预览、OG 预览、JSON-LD 预览。

### 5.3 产品管理能力

1. 产品目录（仅公开图片工具）：
   - `slug/name/summary/status/sort_order/entry_strategy`.
2. 上架策略：
   - `status`: `draft|published|hidden`.
3. 路由策略：
   - `entry_strategy`: `workspace_only|legacy_redirect`.
4. UI 要求：
   - 列表筛选、批量排序、状态切换、操作审计。

### 5.4 运行配置能力

1. 通过后台管理工具执行配置：
   - `primary_provider/model`、`fallback_provider/model`、`timeouts`、`retry`。
2. 发布机制：
   - 配置草稿、发布、版本回滚。
3. 安全：
   - 敏感字段脱敏显示，关键变更二次确认。

## 6. 数据模型清单（P0/P1）

## 6.1 Backend（PostgreSQL）

| 模型 | 变更类型 | 关键字段 | 说明 |
| --- | --- | --- | --- |
| `admin_users` | Extend | `role_scope`, `last_sso_at` | 后台身份边界与登录来源追踪 |
| `seo_entries` | New | `id`, `entity_type`, `entity_id`, `locale`, `meta_title`, `meta_description`, `canonical_url`, `robots_index`, `robots_follow`, `og_title`, `og_description`, `og_image_asset_id`, `twitter_card`, `json_ld`, `status`, `updated_by`, `published_by`, `published_at` | 统一 SEO 主模型 |
| `seo_entry_versions` | New | `seo_entry_id`, `version`, `snapshot`, `created_by`, `created_at` | SEO 版本与回滚 |
| `product_catalogs` | New | `id`, `tool_slug`, `display_name`, `summary`, `status`, `sort_order`, `entry_strategy`, `icon_asset_id`, `default_locale`, `updated_by`, `published_at` | 产品目录与上架状态 |
| `tool_runtime_configs` | New | `id`, `tool_slug`, `primary_provider`, `primary_model`, `fallback_provider`, `fallback_model`, `timeout_seconds`, `retry_policy`, `cost_guardrail`, `status`, `updated_by`, `published_by` | 工具运行配置后台化 |
| `tool_runtime_config_versions` | New | `config_id`, `version`, `snapshot`, `created_by`, `created_at` | 运行配置版本治理 |
| `redirect_rules` | P1 New | `source_path`, `target_path`, `http_code`, `locale`, `is_active`, `priority`, `updated_by` | 重定向治理 |
| `media_assets` | P1 New | `id`, `provider`, `path`, `mime`, `width`, `height`, `size_bytes`, `alt_text`, `created_by` | 媒体资产中心 |

## 6.2 Payload CMS

| 集合/字段 | 变更类型 | 关键字段 | 说明 |
| --- | --- | --- | --- |
| `*-pages.seo` | Refactor | 从 `json` 改为结构化 `seoMeta` 字段组 | 减少自由结构导致的脏数据 |
| `tool-landing-pages` | Repurpose | 作为 `product-content`（仅内容覆盖） | 不再承担独立营销页路由 |
| `ops-configs` | Keep + Guard | 增加 schema 约束与唯一性校验 | 继续承载运营配置 |

## 6.3 迁移顺序

1. 新增表（不替换旧字段）并回填。
2. 后台 UI 切换读写到新模型。
3. 灰度阶段双写（旧 JSON + 新结构）。
4. 稳定后移除旧读路径（P1 末）。

## 7. API 清单（P0/P1）

## 7.1 认证与权限（复用/扩展）

| API | 方法 | 状态 | 说明 |
| --- | --- | --- | --- |
| `/api/v1/admin-auth/login` | POST | Existing | 后台独立登录 |
| `/api/v1/admin-auth/refresh` | POST | Existing | 刷新会话 |
| `/api/v1/admin-auth/session` | GET | Existing | 获取后台会话态 |
| `/api/v1/backoffice/access/users` | GET/PATCH | Existing | 权限治理 |

## 7.2 SEO 中心（P0 New）

| API | 方法 | 角色 | 说明 |
| --- | --- | --- | --- |
| `/api/v1/backoffice/seo/entities` | GET | admin | SEO 实体列表（分页、筛选） |
| `/api/v1/backoffice/seo/entities/{entity_type}/{entity_id}` | GET | admin | SEO 详情（按 locale） |
| `/api/v1/backoffice/seo/entities/{entity_type}/{entity_id}` | PUT | admin | 保存 SEO 草稿 |
| `/api/v1/backoffice/seo/entities/{entity_type}/{entity_id}/publish` | POST | admin | 发布 SEO |
| `/api/v1/backoffice/seo/entities/{entity_type}/{entity_id}/versions` | GET | admin | SEO 历史版本 |
| `/api/v1/backoffice/seo/entities/{entity_type}/{entity_id}/rollback` | POST | admin | SEO 回滚 |
| `/api/v1/backoffice/seo/validate` | POST | admin | SEO 规则校验 |

## 7.3 产品中心（P0 New）

| API | 方法 | 角色 | 说明 |
| --- | --- | --- | --- |
| `/api/v1/backoffice/products` | GET | admin | 产品目录列表 |
| `/api/v1/backoffice/products/{tool_slug}` | GET | admin | 单产品详情 |
| `/api/v1/backoffice/products/{tool_slug}` | PATCH | admin | 更新展示信息/状态 |
| `/api/v1/backoffice/products/reorder` | POST | admin | 批量排序 |
| `/api/v1/backoffice/products/{tool_slug}/publish` | POST | admin | 产品配置发布 |

## 7.4 运行配置中心（P0 New）

| API | 方法 | 角色 | 说明 |
| --- | --- | --- | --- |
| `/api/v1/backoffice/runtime-configs/tools` | GET | admin | 工具运行配置列表 |
| `/api/v1/backoffice/runtime-configs/tools/{tool_slug}` | GET | admin | 运行配置详情 |
| `/api/v1/backoffice/runtime-configs/tools/{tool_slug}` | PUT | admin | 保存运行配置草稿 |
| `/api/v1/backoffice/runtime-configs/tools/{tool_slug}/publish` | POST | admin | 发布运行配置 |
| `/api/v1/backoffice/runtime-configs/tools/{tool_slug}/versions` | GET | admin | 版本列表 |
| `/api/v1/backoffice/runtime-configs/tools/{tool_slug}/rollback` | POST | admin | 回滚指定版本 |

## 7.5 P1 增强 API

| API | 方法 | 说明 |
| --- | --- | --- |
| `/api/v1/backoffice/media/assets` | GET/POST | 媒体上传与管理 |
| `/api/v1/backoffice/redirects` | GET/POST/PATCH | 重定向规则治理 |
| `/api/v1/backoffice/seo/issues` | GET | SEO 问题列表与等级 |
| `/api/v1/backoffice/workflows/approvals` | GET/POST | 审批流与定时发布 |

## 8. 验收标准（DoD）

1. 功能验收：
   - SEO、产品、运行配置三大模块可在统一后台完成“草稿-发布-回滚”。
2. 数据验收：
   - 新模型完整落库，审计链路可追踪操作者与版本。
3. 接口验收：
   - API 契约更新并通过 `./scripts/check-contracts.sh`。
4. 回归验收：
   - `make check-p0` 必须通过；
   - 涉及 UI 交互改动需通过 `make check-all`。

## 9. 风险与阻塞项

1. 风险：旧 JSON SEO 数据质量不齐导致迁移失败。
   - 缓解：先双写 + 校验报告 + 手工修复窗口。
2. 风险：运行配置后台化可能误改生产参数。
   - 缓解：发布二次确认 + 配置版本回滚 + 审计告警。
3. 阻塞：Payload 结构化字段改造需要前端 mapper 同步。
   - 临时方案：过渡期保持兼容读取旧 `seo` JSON。

## 10. 回滚与降级策略

1. API 降级：读路径可切回现有 `/backoffice/content` + 旧配置源。
2. 数据回滚：使用 `*_versions` 表按版本回滚，不直接手改生产行。
3. UI 降级：模块开关关闭 `seo/products/runtime-config` 新入口，仅保留现有模块。

## 11. 执行清单（勾选用）

> P0-A 详细拆分请见：
> `docs/exec-plans/active/unified-backoffice-p0-a-task-cards.md`

### P0-A 契约冻结

- [x] 冻结数据模型 DDL 与 Alembic 迁移草案。
- [x] 冻结 API 契约（请求/响应/错误码/权限矩阵）。
- [x] 更新 `docs/architecture/api-contract.md` 增量章节。

### P0-B 后端与 CMS

- [x] 新增 `seo_entries`、`product_catalogs`、`tool_runtime_configs` 与版本表。
- [x] 实现 P0 API 与审计落库。
- [x] Payload `seoMeta` 字段组与兼容读取落地。

### P0-C 前端后台

- [x] 新增 SEO 中心面板（列表、编辑、校验、发布、回滚）。
- [x] 新增产品中心面板（目录、状态、排序、发布）。
- [x] 新增运行配置面板（参数编辑、发布、版本回滚）。

### P0-D 发布收口

- [ ] 完成数据回填与双写校验。
- [ ] 完成 E2E 与回滚演练记录。
- [ ] 将本计划状态更新为 `Done` 并迁移到 `docs/exec-plans/completed/`。
