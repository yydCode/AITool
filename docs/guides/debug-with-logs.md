# 使用日志排错指南

本指南面向 Harness L2 底座阶段，目标是让 Agent 与人类都能按同一流程排查问题。

## 标准排错流程

1. 先检查服务连通性：

```bash
./scripts/check-health.sh
```

2. 查看最近错误日志：

```bash
./scripts/query-logs.sh --level error --last 30m
```

3. 如果有请求 ID，追踪单次请求：

```bash
./scripts/query-logs.sh --request-id <request-id> --last 30m
```

4. 如果 Loki 不可达，使用原始日志：

```bash
./scripts/query-logs.sh --raw
```

## 关键字段说明

- `event`：日志事件名。
- `level`：日志级别。
- `request_id`：请求关联键，可串联上下游日志。
- `status`：请求状态码或逻辑状态。
- `latency_ms`：耗时（毫秒）。

## 故障闭环要求

1. 每次修复后，至少执行 `make check-p0`。
2. 与页面或渲染相关的修复，额外执行 `make check-p1`。
3. 如果是文档或契约问题，执行 `make doc-check` 与 `./scripts/check-contracts.sh`。
