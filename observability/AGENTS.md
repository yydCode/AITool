# 可观测性系统指南

## 📍 当前位置：日志与指标采集层 (`/observability`)

本项目使用 Loki (日志聚合) + Promtail (日志采集) + Grafana (可视化面板) 作为可观测性平台。所有的应用都会向外输出 **结构化 JSON 日志**，以便于通过 LogQL 进行查询和机器解析。

## 🔍 排错标准流程

当你在运行测试或者启动时遇到代码报错，请**停止使用 print 来调试**，这是被严格禁止的。请按照以下标准顺序进行排查：

1. **服务检查**：运行 `./scripts/check-health.sh` 确认是否所有容器都在线。
2. **快速过滤错误**：运行 `./scripts/query-logs.sh --level error --last 10m`。
3. **定位业务模块**：如果你知道是某个具体的 AI 工具出错，运行 `./scripts/query-logs.sh --tool {slug} --last 30m`，其中 `{slug}` 是工具的外键 ID。
4. **全链路追踪**：如果你在前端报错中得到了 `Headers["X-Request-ID"]`，可以拷贝它并运行 `./scripts/query-logs.sh --request-id <ID>` 来获取前后端该次请求的完整生命周期日志。
5. **分析与修复**：仔细分析返回的 JSON 日志中的 `error` 和 `traceback` 字段，定位根因后再动手修改代码。
6. **回归验证**：修复代码后，运行 `make check-all` 验证，然后再次运行 `check-health.sh` 确认故障恢复。

## 📊 面板查看

人类使用者可以访问 `http://localhost:3001` 来查看 Grafana 面板，里面预配置了延迟 P95、吞吐量和错误率的可视化图表。
