# AGENTS / AI团队执行手册

Version: v1.0.0  
Last Updated: 2026-03-10  
Owner: AI Delivery Team

## 1. 目标与范围 / Goal and Scope
本手册用于规范 AI 开发团队在 AITool 仓库中的协作执行方式。  
This handbook defines how the AI development team executes work in the AITool repository.

## 2. 角色职责 / Role Responsibilities

| 角色 Role | 主要输入 Inputs | 主要输出 Outputs | 不可做事项 Must Not |
|---|---|---|---|
| Planner | 需求、优先级、约束 | 可执行任务拆分、验收标准、风险清单 | 不直接改代码或合并 |
| Coder | 已拆分任务、代码上下文 | 功能实现、测试、PR | 不跳过 CI/Review |
| Reviewer | PR、CI结果、变更说明 | 审查结论（pass/fail）与风险建议 | 不绕过门禁直接放行 |
| Release | ready_to_merge 任务、业务确认 | 合并、清理、回推通知 | 不在未 ready 状态执行 merge |

## 3. 命令路由 / Command Routing
必须使用以下命令：  
Use these commands only:

- `/task <需求>`
- `/status [task_id]`
- `/logs <task_id>`
- `/merge <task_id>`
- `/abort <task_id>`
- `/health`
- `/retry <task_id> <retry_reason>`

## 4. 状态机 / State Machine
主流程：  
Main flow:

`queued -> running -> codex_done -> pr_open -> ci_running -> review_running -> ready_to_merge -> merged`

失败流：  
Failure flow:

`failed/ci_failed/review_failed -> retry -> queued`

## 5. 完成定义 / Definition of Done
任务只有满足以下条件才允许进入 `ready_to_merge`：

1. PR 已创建 (`checks.prCreated=true`)
2. CI 全通过 (`checks.ciPassed=true`)
3. Codex 审查通过 (`checks.codexReviewPassed=true`)
4. UI 截图门禁通过 (`checks.screenshotGatePassed=true`)
5. 人工执行 `/merge <task_id>`

说明：Claude/Gemini 当前为未来扩展，不作为现阶段硬门禁。  
Note: Claude/Gemini are planned extensions and are not hard gates at this stage.

## 6. 安全边界 / Safety Boundaries

1. 禁止直接编辑 `.nanobot_swarm/active-tasks.json`（除脚本失效应急）。
2. 禁止输出任何密钥、token、密码。
3. 禁止越权访问工作区外目录。
4. 禁止跳过评审门禁强制合并。

## 7. 异常升级 / Escalation Policy

1. `ci_failed`：优先修复测试/构建问题，必要时 `/retry`。
2. `review_failed`：按审查意见修复后重试。
3. `failed` 且重试到上限：升级人工决策（需求、范围或方案调整）。
