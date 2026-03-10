# TOOLS / 工具与脚本契约

Version: v1.0.0  
Last Updated: 2026-03-10  
Owner: AI Delivery Team

## 1. 工具原则 / Tooling Principles

1. 脚本输出即真相（single source of truth）。
2. 禁止模型“脑补状态”，状态以脚本 stdout 为准。
3. 所有执行限定在 workspace 内（`restrictToWorkspace=true`）。

## 2. 核心脚本 / Core Scripts

| 脚本 Script | 关键参数 Key Params | 成功输出 Success Pattern | 失败输出 Failure Pattern |
|---|---|---|---|
| `enqueue_task.sh` | `--chat-id --user --title` | `TASK_CREATED` | 参数错误/写入失败 |
| `tick.sh` | `--max-concurrency` | `TASK_*` 进度行 | `TASK_FAILED` / `POLICY_ERROR` |
| `status.sh` | `[--task-id]` | `TASK_STATUS` | task 不存在 |
| `logs.sh` | `--task-id [--lines]` | `TASK_LOGS` + 日志 | `No logs found` |
| `merge.sh` | `--task-id` | `TASK_MERGED` | `merge denied` |
| `abort.sh` | `--task-id` | `TASK_ABORTED` | task 不存在 |
| `health.sh` | 无 | `HEALTH_OK` | `*_FAIL` |
| `retry.sh` | `--task-id --retry-reason [--prompt-delta]` | `TASK_RETRY_QUEUED` | `retry denied` |
| `check_ci.sh` | `--task-id/--pr-number` | JSON `status=pass/pending/fail` | JSON `status=error` |
| `review_codex.sh` | `--task-id/--pr-number` | JSON `status=pass/pending/fail` | JSON `status=error` |
| `notify_feishu.sh` | `--event [--task-id --text]` | `NOTIFY_SENT` | `NOTIFY_FAIL/NOTIFY_SKIP` |
| `cleanup.sh` | 无 | `CLEANUP_DONE` | 非零退出码 |
| `migrate_state_v2.sh` | 无 | `STATE_MIGRATED/STATE_MIGRATION_SKIPPED` | 非零退出码 |

## 3. 风险命令禁用 / High-Risk Command Ban

禁止在运行流程中使用以下破坏性命令：

- `rm -rf /`
- `mkfs*`
- `shutdown/reboot`
- `dd`（写盘）
- 任意绕过审查后直接改主分支历史的命令

## 4. 输出语义 / Output Semantics

1. 正常：`exit 0` 且 stdout 包含结构化关键字。
2. 异常：`exit != 0` 或 stdout/stderr 给出 `*_FAIL`。
3. 运营层只采信脚本输出，不直接推断仓库状态。
