# Harness Engineering 总览

## 1. 目标

本项目的 Harness Engineering 目标不是“让 Agent 更会说”，而是让 Agent 在真实工程环境中更可控、更可验证、更可恢复。
仓库采用“Claude Code 的运行时优先”与“Codex 的制度优先”组合策略：

- 运行时侧：把连续执行、错误恢复、上下文预算、日志回溯、UI 校验当成主路径
- 制度侧：把 `AGENTS.md` 分层、文档事实源、分层架构、Linter 指令、检查命令与脚本约束显式写进仓库

## 2. 设计原则

1. 控制面先于模型能力：先定义边界、目录职责、验证与恢复，再讨论模型是否足够聪明。
2. 仓库是唯一事实源：架构、契约、检查、恢复、计划和局部规则都要沉淀到仓库内，而不是藏在口头经验里。
3. AGENTS 只是地图，不是百科：根 `AGENTS.md` 负责导航与稳定规则，局部流程继续下沉到 `docs/` 与子目录 `AGENTS.md`。
4. 任务闭环必须完整：理解现状、实现、验证、排障、文档更新、完成定义缺一不可。
5. 工具与能力都要受管：图片能力路由、模型代理、日志查询、UI 校验、数据库迁移都属于受约束执行接口。
6. 错误路径就是主路径：`check` 失败、日志异常、供应商报错、上下文失配都必须有明确恢复动作，而不是靠“再试一次”。
7. 验证独立于实现：写出代码不等于问题解决；必须通过类型、Lint、单测、契约校验、UI 校验与日志回溯来证明。
8. 项目记忆必须持续沉淀：每次改动都要留下带真实时间戳的记忆条目，确保后续 Agent 能恢复上下文。
9. 文档和规则要可演进：稳定规则放在 AGENTS，深流程放在 `docs/`，阶段性任务放在 `docs/exec-plans/`，避免一份文件无限膨胀。

## 3. 本仓库的控制面分层

| 层级 | 载体 | 作用 |
| --- | --- | --- |
| 仓库级 | `AGENTS.md` | 稳定规则、导航、完成定义 |
| 子系统级 | `*/AGENTS.md` | 局部边界、入口文件、局部验证命令 |
| 事实源级 | `docs/architecture/*`、`docs/guides/*`、`docs/harness/*` | 架构、契约、工作流、演进制度 |
| 记忆级 | `docs/project-memory/*` | 改动历史、实现背景、验证证据 |
| 验证级 | `Makefile`、各子项目脚本、`scripts/check-*.sh` | 机械化反馈与门禁 |
| 恢复级 | `scripts/query-logs.sh`、`scripts/check-health.sh`、`observability/` | 运行时排障与错误解释能力 |
| 计划级 | `docs/exec-plans/*` | 跨层任务的状态、阻塞、验收记录 |

## 4. 为什么这样组合

- 借鉴 Claude Code 官方文档与设计经验，本项目把记忆、日志、验证、恢复与工具边界视为运行时纪律，而不是“提示词技巧”。
- 借鉴 Codex 官方实践与 OpenAI 的 Harness Engineering 文章，本项目把 `AGENTS.md`、文档分层、Linter 指令、可观测性与自动化检查沉淀成制度化控制面。
- 两者合并后的落地方式是：稳定规则少而硬，深流程按需读取，检查和恢复都通过脚本与目录结构显式暴露。

## 5. 仓库级完成定义

一个改动要算“完成”，至少需要同时满足：

1. 目标层级正确，没有把职责混到错误目录。
2. 相关类型、契约、文档、项目记忆和局部规则同步更新。
3. 根目录 `make check-p0` 通过；涉及 UI 或跨层回归时 `make check-all` 通过。
4. 若过程中出现故障，已经通过日志/健康检查确认根因，而不是靠侥幸通过。
5. 变更后的仓库仍然能作为下一个 Agent 的事实源继续工作。

## 6. 官方参考

- OpenAI: [Harness engineering](https://openai.com/index/harness-engineering/)
- OpenAI: [Introducing Codex](https://openai.com/index/introducing-codex/)
- Anthropic: [Claude Code overview](https://docs.anthropic.com/en/docs/claude-code/overview)
- Anthropic: [Claude Code memory](https://docs.anthropic.com/en/docs/claude-code/memory)
- Anthropic: [Claude Code hooks](https://docs.anthropic.com/en/docs/claude-code/hooks)
