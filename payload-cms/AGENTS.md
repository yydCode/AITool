# Payload CMS 子项目 AGENTS

## 1. 作用域

你当前位于 `payload-cms/`，这里负责官方 Payload Admin 集成、内容集合定义、健康检查与 CMS 运行入口。
先服从根入口 [`../AGENTS.md`](../AGENTS.md)，再应用本地规则。

## 2. 本地事实源

- [payload-cms 运行说明](README.md)
- [系统架构总览](../docs/architecture/overview.md)
- [任务闭环与验证模型](../docs/harness/operating-model.md)

## 3. 本层职责

- 管理 Payload Admin 登录入口与集合 Schema
- 承载营销内容、博客、工具落地页与运营配置的内容模型
- 提供 `GET /health` 等 CMS 健康检查接口
- 不承接业务主域鉴权、额度账本、工具执行与图片能力编排

## 4. 任务闭环

1. 修改集合结构前，先确认会不会影响前端 `cms:seed` / `cms:health`、后台内容中心和现有 slug 约定。
2. 修改 `src/payload.config.ts`、集合定义或后台布局后，至少执行：
   - `npm run generate:types`
   - `npm run build`
3. 任何本地改动都仍然必须生成项目记忆，规则见 [`../docs/project-memory/README.md`](../docs/project-memory/README.md)。
4. 如果变更影响内容模型、管理入口、健康检查或环境变量，及时更新 `README.md`、项目记忆与相关架构文档。
5. Docker 场景下联调时优先检查 `PAYLOAD_BASE_URL`、`PAYLOAD_INTERNAL_BASE_URL` 与管理员账号初始化配置。

## 5. 本地纪律

1. 集合 schema、共享字段和后台入口要模块化管理，不要把多套内容模型逻辑堆进单个配置块。
2. 新增字段、校验或工作流约束时，补中文注释说明用途、默认值、发布风险与兼容性影响。
3. 后台账号体系与业务前台用户体系分离；任何桥接或 SSO 方案都必须显式说明边界，不能在本层隐式混用。
