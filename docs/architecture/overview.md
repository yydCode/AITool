# 系统架构总览

本项目是一个 harness-first 的 Agent Monorepo，目标是在强约束、强反馈、强恢复能力下稳定开发与迭代 AI 工具平台。

## 服务与职责

- 前端 `frontend/`：Next.js 16（App Router），负责营销页、认证交互、工具目录、统一工作台、后台聚合壳层与 SSE 渲染。
- 后端 `backend/`：FastAPI，负责鉴权、用户与额度、工具编排、供应商路由、SSE 输出、结构化日志与后台 API。
- 模型代理 `litellm/`：统一承担文本、VLM 与提示词辅助链路的模型代理。
- 内容中台 `payload-cms/`：负责内容集合、后台管理入口、内容健康检查与 CMS 读写模型。
- 可观测性 `observability/`：Loki + Promtail + Grafana，负责日志采集、查询与运行时回溯。

## 当前产品状态

- 已实现认证、用户信息、工具目录、工具详情与统一 SSE 执行接口。
- 已实现 5 个公开图片工具：
  - `background-remover`
  - `image-upscaler`
  - `magic-eraser`
  - `change-background`
  - `watermark-remover`
- `text-generator` 仍保留在后端，作为兼容入口与文本辅助链路，不再是公开主能力。
- 图片主链路采用能力级路由：
  - `fal` 优先承接背景移除、图像放大
  - `ByteDance` 优先承接局部修复、换背景、去水印
  - `LiteLLM / OpenRouter` 仅用于文本、VLM 与提示词辅助
- 已实现结构化日志、`request_id` 全链路追踪、P0/P1 分级检查、契约校验与文档引用校验。

## Harness 控制面组成

- 仓库级规则：[`../../AGENTS.md`](../../AGENTS.md)
- 局部规则：各子项目 `AGENTS.md`
- 任务闭环：[`../harness/operating-model.md`](../harness/operating-model.md)
- 架构与契约：本目录文档
- 验证与恢复：`Makefile`、`scripts/check-health.sh`、`scripts/query-logs.sh`

## 开发原则

- Humans steer, Agents execute：人类定义目标、边界、验收与优先级，Agent 负责实现、验证与文档沉淀。
- 代码仓库是唯一事实源：设计决策、规则、脚本、恢复路径和计划都沉淀在仓库内。
- 先闭环后扩展：先保证现有图片主链路、后台配置链路与反馈链路可控，再继续扩展能力。
