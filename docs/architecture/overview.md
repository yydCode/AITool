# 系统架构总览

本项目是一个 Agent-first 的 Monorepo，目标是让 AI Agent 在强约束与可验证反馈中稳定开发。

## 分层与服务

- 前端：Next.js（App Router），负责认证交互、工具列表、工具执行页面与 SSE 流式渲染。
- 后端：FastAPI，负责认证、工具编排、额度扣减、SSE 输出与结构化日志。
- 模型代理：LiteLLM，统一路由到不同模型提供商。
- 可观测性：Loki + Promtail + Grafana，支持日志回溯与故障定位。

## 当前状态（Harness L2 业务闭环阶段）

- 已实现：`/api/v1/auth/*`、`/api/v1/users/*`、`/api/v1/tools/*`（含 SSE）。
- 已实现：默认工具 `text-generator`，默认模型 `gpt-5.4`，模型不可用时严格失败。
- 已实现：结构化日志字段规范与 `request_id` 全链路追踪。
- 已实现：P0/P1 分级检查、CI 自动回修 issue、文档与契约一致性校验。
- 规划中：图像工具功能（背景移除、放大、橡皮擦、换背景）。

## 开发原则

- Humans steer, Agents execute：人类负责目标、约束与验收，Agent 负责实现与迭代。
- 代码仓库是唯一事实源：设计决策、规则、流程都沉淀到仓库内。
- 先闭环后扩展：先保证一条工具链路深度可控，再扩展工具数量。
