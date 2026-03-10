# AITool / AI工具站

Version: v1.0.0  
Last Updated: 2026-03-10  
Owner: AI Delivery Team

## 1. 3分钟上手 / 3-Minute Quick Start

1. 检查服务状态

```bash
systemctl is-active nanobot-qq
docker ps --filter name=nanobot-gateway
```

2. 验证链路健康

```bash
docker exec nanobot-gateway sh -lc "cd /data/workspace && ./.nanobot_swarm/scripts/health.sh"
```

3. 从需求到交付

```text
/task <需求> -> /status -> /logs -> ready_to_merge -> /merge <task_id>
```

## 2. 关键命令 / Key Commands

- `/task <需求>`
- `/status [task_id]`
- `/logs <task_id>`
- `/retry <task_id> <retry_reason>`
- `/abort <task_id>`
- `/merge <task_id>`
- `/health`

## 3. 文档导航 / Documentation Map

- [AGENTS.md](./AGENTS.md): 团队执行规则与状态机
- [TOOLS.md](./TOOLS.md): 脚本契约与安全边界
- [HEARTBEAT.md](./HEARTBEAT.md): 巡检与清理节奏
- [USER.md](./USER.md): 需求模板与验收标准
- [SOUL.md](./SOUL.md): 团队价值观与质量红线

## 4. 当前边界与下一步 / Current Boundary and Next Steps

当前已实现：Feishu 驱动的任务编排、worktree/tmux 执行、PR/CI 状态推进、Codex 门禁、人工 merge。  
待完善：业务站点代码骨架（`apps/web`）、完整 CI workflow 文件、主分支 required checks 固化。

## 5. 同步机制 / Documentation Sync

`AITool` 为文档真相源。每次拉取仓库后执行：

```bash
/srv/nanobot-qq/bin/sync_team_docs.sh
```

该脚本会将 `AGENTS.md` 同步到运行目录，并将其余团队文档同步到 `/srv/nanobot-qq/workspace/docs/team/`。
