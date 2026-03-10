# HEARTBEAT / 巡检与日常运维

Version: v1.0.0  
Last Updated: 2026-03-10  
Owner: AI Delivery Team

## 1. 固定节奏 / Fixed Cadence

1. 任务巡检 `tick`: 每 5 分钟（300s）
2. 日常清理 `cleanup`: 每 24 小时（86400s）

## 2. 巡检目标 / Monitoring Targets

每次巡检必须关注：

1. 队列积压（queued 数）
2. 运行中的任务（running/ci_running/review_running）
3. 失败任务数量（failed/ci_failed/review_failed）
4. 首次 ready_to_merge 通知是否发送

## 3. 心跳任务模板 / Heartbeat Task Template

```text
Task ID:
Goal:
Acceptance:
Timeout:
Escalation Owner:
```

## 4. 告警阈值 / Alert Thresholds

1. 连续 3 次 tick 存在同一任务失败 -> 升级人工
2. queued > MAX_CONCURRENCY * 3 持续 30 分钟 -> 评估扩容或拆分
3. 任一任务达到 `attempt=max_attempts` -> 必须人工复盘

## 5. 每日清理项 / Daily Cleanup Checklist

1. 清理 merged/aborted 的 worktree
2. 归档任务日志
3. 检查 cron 任务状态是否正常
4. 抽样验证 `health.sh`
