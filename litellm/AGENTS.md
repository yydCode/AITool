# LiteLLM 代理层 AGENTS

## 1. 作用域

你当前位于 `litellm/`，这里是模型与辅助推理代理层，不是图片主执行编排层。
先服从根入口 [`../AGENTS.md`](../AGENTS.md)，再应用本地规则。

## 2. 本地事实源

- [系统架构总览](../docs/architecture/overview.md)
- [数据流说明](../docs/architecture/data-flow.md)
- [如何接入一个新的大模型](../docs/guides/new-model.md)
- [模型选型 Spike 机制](../docs/guides/model-selection-spike.md)

## 3. 本层职责

- 维护 `config.yaml` 中的模型别名、供应商凭据引用与基础路由配置
- 为后端提供 OpenAI 兼容的统一入口
- 承担文本、VLM 与提示词辅助链路
- 不承担图片主执行编排决策；图片主链路的能力路由在后端服务层治理

## 4. 任务闭环

1. 当需求涉及“新增模型”“调整文本辅助模型”“替换 VLM / OpenRouter / LiteLLM 路由”时，优先修改本目录配置。
2. 修改后检查命名是否稳定、环境变量是否显式、默认别名是否会影响后端既有调用。
3. 更新配置后执行 `docker-compose restart llm-proxy`，并在需要时联动后端别名引用。
4. 任何本地改动都仍然必须生成项目记忆，规则见 [`../docs/project-memory/README.md`](../docs/project-memory/README.md)。
5. 如果变更影响模型能力边界、默认模型或回退策略，同步更新相关文档、项目记忆与执行计划。

## 5. 本地纪律

1. 配置要按职责分段，新增复杂路由时必须补中文注释，写清用途、环境变量依赖和风险边界。
2. 不要把实验性模型长期留在正式默认链路中；先通过 Spike 机制验证，再决定是否晋升。
3. 不要把图片主执行能力错误地下沉到 LiteLLM；本层只做统一代理，不替代后端能力治理。
