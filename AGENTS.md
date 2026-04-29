# AI 工具平台 - 仓库级 AGENTS 控制面入口

本文件只保留稳定的仓库级规则、导航与完成定义。
详细流程、局部约束和演进计划都应继续下沉到 `docs/` 与子目录 `AGENTS.md`，不要把根文件写成百科全书。

## 1. 先确认你在哪一层

进入具体目录后，不要猜测规则，直接读取对应入口：

- 前端应用：[`frontend/AGENTS.md`](frontend/AGENTS.md)
- 后端服务：[`backend/AGENTS.md`](backend/AGENTS.md)
- 模型代理：[`litellm/AGENTS.md`](litellm/AGENTS.md)
- 可观测性：[`observability/AGENTS.md`](observability/AGENTS.md)
- 内容中台：[`payload-cms/AGENTS.md`](payload-cms/AGENTS.md)

## 2. 先读这些事实源

### Harness Engineering

- [Harness 总览](docs/harness/overview.md)
- [任务闭环与验证模型](docs/harness/operating-model.md)
- [AGENTS 设计规范](docs/harness/agents-design.md)
- [项目级演进路线图](docs/harness/roadmap.md)
- [项目记忆系统](docs/project-memory/README.md)
- [执行计划目录约定](docs/exec-plans/README.md)

### 架构与契约

- [系统架构总览](docs/architecture/overview.md)
- [数据流说明](docs/architecture/data-flow.md)
- [前后端 API 契约](docs/architecture/api-contract.md)

### 常见任务

- [如何添加一个新的 AI 工具](docs/guides/new-tool.md)
- [如何接入一个新的大模型](docs/guides/new-model.md)
- [模型选型 Spike 机制](docs/guides/model-selection-spike.md)
- [项目页面 UI 设计与交互统一规范](docs/guides/ui-design-rules.md)
- [日志排错指南](docs/guides/debug-with-logs.md)

## 3. 当前产品基线

- 当前公开主能力收敛为 3 组：`generate`、`edit`、`repair`
- `text-generator` 仍保留在后端，用于兼容历史入口和文本/VLM/提示词辅助链路，不再是公开主能力
- 图片主执行统一走 `APIMart gpt-image-2`
- 后端运行基线是 `backend-api + backend-worker`：
  - `backend-api` 负责鉴权、计费、任务创建、SSE 与后台 API
  - `backend-worker` 负责消费 job 队列、提交供应商、轮询状态与结果落库
- `LiteLLM / OpenRouter` 仅用于未来文本、VLM 与提示词辅助链路，不属于默认图片主链路
- 内容与后台配置已回归主后端；`payload-cms/` 仅保留为 legacy/迁移参考，不属于默认生产核心拓扑

## 4. 标准任务闭环

1. 先判断任务归属层级；跨层任务先读根文档，再读各子模块入口。
2. 先确认当前代码、契约、日志与配置，再动手实现；不允许靠记忆假设现状。
3. 实现时保持依赖单向、类型优先、模块单一职责；新增或修改复杂逻辑时写清中文注释，解释职责、边界和设计原因。
4. 任何项目改动都必须在 `docs/project-memory/entries/YYYY-MM-DD.md` 中追加一条项目记忆，并写入真实准确到分钟的时间戳，格式固定为 `YYYY-MM-DD  HH:MM`。
5. 如果接口、数据流、操作路径或约束发生变化，同步更新对应 `docs/`、`AGENTS.md`、项目记忆与执行计划文档。
6. 提交前必须在根目录运行 `make check-p0`；涉及 UI、交互或跨层回归时再运行 `make check-all`。
7. 一旦 `check` 或运行时失败，先执行 `./scripts/check-health.sh`、`./scripts/query-logs.sh --level error --last 30m`，再参考 [排错指南](docs/guides/debug-with-logs.md) 继续定位。

## 5. 全局工程纪律

1. 绝对服从 Linter：如果 ESLint / Ruff 错误里附带 `[Codex 指令]`，必须按其要求修复，禁止用关闭规则的方式绕过。
2. 先写类型，后写逻辑：前后端默认维持最严格类型检查模式，禁止把 `any`、弱校验或隐式结构当长期方案。
3. 默认模块化拆分：路由、业务逻辑、数据访问、UI、工具函数、配置、类型必须按职责分层，不允许继续把多类职责堆进单个超大文件。
4. 默认使用完整中文注释：注释重点解释为什么、边界是什么、失败如何处理，而不是重复代码字面意思。
5. 项目记忆属于顶级要求：任何改动都必须附带详细记忆记录，并通过项目记忆校验脚本。
6. 保持响应闭环：如果目标不清晰，或出现无法自主修复的关键阻塞，必须停下来向使用者确认。
7. 禁止绕过规则：不得关闭检查、降低 CI 门禁、跳过契约更新或项目记忆更新，或用临时脚本污染正式链路来“通过构建”。
