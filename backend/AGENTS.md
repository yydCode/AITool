# 后端子项目 AGENTS

## 1. 作用域

你当前位于 `backend/`，这里负责鉴权、额度/计费、能力编排、供应商适配、job worker、SSE 输出、后台 API 与结构化日志。
先服从根入口 [`../AGENTS.md`](../AGENTS.md)，再应用本地规则。

## 2. 本地事实源

- [后端在全局架构中的位置](../docs/architecture/overview.md)
- [数据流说明](../docs/architecture/data-flow.md)
- [前后端 API 契约](../docs/architecture/api-contract.md)
- [日志排错指南](../docs/guides/debug-with-logs.md)

## 3. 分层约束

后端采用分层单向依赖，禁止跨层反向调用：

- 第 5 层：`app/api/`，HTTP 路由、请求解析、响应装配
- 第 4 层：`app/services/`，业务编排、供应商路由、事务边界
- 第 3 层：`app/repositories/`，数据库 CRUD 与查询封装
- 第 2 层：`app/schemas/`，Pydantic 校验与序列化模型
- 第 1 层：`app/models/`，SQLAlchemy ORM 实体

## 4. 后端任务闭环

1. 先判断问题属于 API、编排、数据访问、契约模型还是供应商适配，不要把查询、编排和响应拼装混写在一个 Service 中。
2. 涉及新接口或 SSE 字段时，先同步考虑 `docs/architecture/api-contract.md` 与前端类型契约。
3. 修改模型时，检查是否需要 Alembic 迁移；修改供应商策略、worker 队列或 SSE 状态流时，检查是否影响成本计量、恢复路径和日志字段。
4. 任何本地改动都仍然必须生成项目记忆，规则见 [`../docs/project-memory/README.md`](../docs/project-memory/README.md)。
5. 提交前至少运行：
   - `make lint`
   - `make typecheck`
   - `make test`
6. 根目录最终仍需通过 `make check-p0`；若运行时报错，优先用 `check-health.sh` 与 `query-logs.sh` 回溯，不要用 `print` 盲调。

## 5. 本地纪律

1. 所有业务代码必须先有明确类型与 Schema，再写逻辑；Mypy strict 失败不是可选项。
2. 结构化日志是正式接口的一部分；服务层的重要状态流转、错误和供应商回退必须写 `structlog`，禁止 `print`。
3. 图片主执行统一走 `APIMart gpt-image-2`；`backend-api` 负责创建与查询，`backend-worker` 才是正式执行单元。
4. 高风险能力要单独治理：供应商适配、扣费、队列消费、重试、上传资源处理都应拆成独立模块，不要把异常分支塞进一个超长函数。
