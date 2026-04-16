# 可观测性子项目 AGENTS

## 1. 作用域

你当前位于 `observability/`，这里负责 Loki、Promtail、Grafana 与日志查询脚本，是运行时恢复路径的一部分。
先服从根入口 [`../AGENTS.md`](../AGENTS.md)，再应用本地规则。

## 2. 本地事实源

- [Harness 总览](../docs/harness/overview.md)
- [任务闭环与验证模型](../docs/harness/operating-model.md)
- [数据流说明](../docs/architecture/data-flow.md)
- [日志排错指南](../docs/guides/debug-with-logs.md)

## 3. 标准排错顺序

运行时失败后，先执行下面的恢复链路，而不是直接猜代码：

1. `./scripts/check-health.sh`，确认服务是否在线
2. `./scripts/query-logs.sh --level error --last 10m`，快速看最近错误
3. 如果已知工具或请求 ID，进一步按 `--tool` 或 `--request-id` 缩小范围
4. 在 Loki / Grafana 中确认错误是否为单点故障、级联故障或回退风暴
5. 修复代码前后都要补项目记忆，规则见 [`../docs/project-memory/README.md`](../docs/project-memory/README.md)
6. 修复代码后重新运行 `make check-p0` 或 `make check-all`

## 4. 本地纪律

1. 禁止用 `print` 替代正式日志链路；系统错误必须能通过结构化字段回溯。
2. 新增采集规则、查询脚本、告警说明时，必须补中文注释，写清数据来源、用途和故障影响。
3. 查询脚本、标签名、日志字段属于控制面的一部分，修改时要考虑对排障、报表和自动化恢复的连锁影响。
