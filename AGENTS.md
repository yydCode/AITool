# AI 工具平台 (Harness Engineering 试点) - 顶级入口

欢迎！所有的开发任务必须遵循 Harness Engineering 原则。
当前项目是一个 Monorepo 结构，包含明确的分层约束。
当前处于 Harness L2 图片工具首版业务闭环阶段：
- 已实现认证、工具目录与 5 个图片工具执行链路：
  - `background-remover`
  - `image-upscaler`
  - `magic-eraser`
  - `change-background`
  - `watermark-remover`
- `text-generator` 仍保留在后端，主要用于兼容历史入口和文本辅助链路，不再是公开主能力。
- 图片主链路采用能力级路由：
  - `fal` 优先承接背景移除、图像放大
  - `ByteDance` 优先承接局部修复、换背景、去水印
  - `LiteLLM / OpenRouter` 仅用于文本、VLM 与提示词辅助，不作为图片主执行入口

## 📍 你的当前位置：项目根目录

如果你需要了解具体模块的细节，**不要猜测，直接访问对应目录的内部导航文件**：

- **🖥️ 前端开发** (Next.js 16) -> 查看 [`frontend/AGENTS.md`](frontend/AGENTS.md)
- **⚙️ 后端开发** (FastAPI) -> 查看 [`backend/AGENTS.md`](backend/AGENTS.md)
- **🤖 大模型路由** (LiteLLM) -> 查看 [`litellm/AGENTS.md`](litellm/AGENTS.md)
- **📊 可观测性栈** (Loki/Grafana) -> 查看 [`observability/AGENTS.md`](observability/AGENTS.md)

## 🏗️ 架构概览

如果你需要了解系统全局架构、数据流或前后端契约，请查阅：
- [系统架构总览](docs/architecture/overview.md)
- [数据流说明](docs/architecture/data-flow.md)
- [前后端 API 契约](docs/architecture/api-contract.md)

## 🛠️ 全局工作流与指令

### 1. 验证你的工作 (反馈层)
在提交任何修改前，必须在根目录运行：
```bash
make check-p0
```
P0 为阻断检查，包含：前端类型/Lint/单测 + 后端 Ruff/Mypy/Pytest + 文档链接校验 + 契约一致性校验。

如需完整回归（含非阻断项），运行：
```bash
make check-all
```
其中 `check-all = check-p0 + check-p1`，`check-p1` 包含 UI 自动验证与扩展回归检查。

### 2. 本地开发环境
首次拉取仓库先准备依赖：
```bash
make setup
```

启动整个协议栈：
```bash
make dev
```
或直接使用 docker-compose：
```bash
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

### 3. 排错流程 (可观测层)
如果 `make check-all` 或运行时出现报错，**停止盲目修改代码**。按照以下步骤排查：
- 运行 `./scripts/check-health.sh` 检查服务连通性
- 运行 `./scripts/query-logs.sh --level error --last 30m` 提取结构化错误日志
- 参考 [排错指南](docs/guides/debug-with-logs.md) 分析根因

### 4. 常见开发任务
如果你收到具体的开发需求，请严格按照以下标准流程执行：
- [如何添加一个新的 AI 工具](docs/guides/new-tool.md)
- [如何接入一个新的大模型](docs/guides/new-model.md)
- [模型选型 Spike 机制](docs/guides/model-selection-spike.md)

## 🧩 代码组织与注释规范

1. **默认使用模块化开发**：新增功能时必须优先按职责拆分模块、服务、组件、类型和配置，避免把路由、业务逻辑、数据访问、视图渲染、工具函数混写在同一个文件中。
2. **注释默认使用详细完整的中文**：新增或修改代码时，必须补充足够清晰的中文注释，至少说明模块职责、关键流程、输入输出、边界条件、异常处理和设计意图。
3. **注释不能只翻译代码字面含义**：注释应重点解释“为什么这样设计”“这一段要保证什么”“有哪些前置条件或风险”，避免写成机械重复代码的无效注释。
4. **单文件代码量要受控**：每个文件都应保持单一职责；如果一个文件已经承载多类职责、逻辑链路过长、复用困难或阅读成本明显升高，就必须继续拆分模块，而不是持续堆叠代码。
5. **遵循主流工程范式**：默认采用分层设计、接口清晰、类型明确、依赖单向、复用抽象、测试同步更新的实现方式；禁止一次性脚本式、临时拼接式或难以维护的实现。

## ⚠️ 核心规则约束

1. **绝对服从 Linter**：如果我们自定义配置好的 ESLint/Ruff 给出了错误并附带 `[Codex 指令]`，绝对服从其指示。不要通过禁用 Linter 来绕开错误。
2. **先写类型，后写逻辑**：前后端都必须处于最严格的类型检查模式下（TypeScript strict, Mypy strict）。
3. **保持响应闭环**：如果不确定当前的请求目标是什么或者你遭遇了无法修复的关键问题，你应该停下来向使用者提问。
4. **禁止绕过规则**：不得通过临时关闭检查、注释校验脚本或降低 CI 门禁来“通过构建”。
