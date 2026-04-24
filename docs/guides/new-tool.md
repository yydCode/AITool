# 添加新 AI 工具标准流程

当接收到“增加一个新的 AI 工具”的需求时，请严格按照本流程执行，并逐项打勾确认。

## 第一阶段：后端逻辑（Backend）

- [ ] 1. 在 `backend/app/models/tool.py` 与种子逻辑中注册工具定义（`slug/name/config`）。
- [ ] 2. 在 `backend/app/schemas/tool.py` 中扩展该工具输入/输出契约。
- [ ] 3. 在 `backend/app/services/tool_service.py` 增加执行编排（额度检查、SSE 事件、usage 记录）。
- [ ] 4. 在 `backend/app/api/v1/tools.py` 注册该工具路由分支（如需要）。
- [ ] 5. 在 `backend/app/tests/test_tools.py` 补充成功与失败链路测试。
- [ ] 6. 运行 `cd backend && make check` 确认 Ruff/Mypy/Pytest/Alembic 全通过。

## 第二阶段：前端 UI（Frontend）

- [ ] 1. 在 `frontend/src/types/contracts.ts` 补充工具契约类型。
- [ ] 2. 在 `frontend/src/services/tools.ts` 与 `frontend/src/hooks/use-tool-execution.ts` 接入 API/SSE。
- [ ] 3. 在统一工作台入口（`/workspace?tool={slug}`）补齐工具默认选中与错误回退逻辑。
- [ ] 4. 在 `frontend/e2e/verify-ui.spec.ts` 补充该工具的工作台入口与路由导流校验（`/tools/{slug} -> /workspace?tool={slug}`）。
- [ ] 5. 运行 `cd frontend && npm run check:all`。

## 第三阶段：全局回归与提交

- [ ] 1. 在根目录运行 `make check-all`。
- [ ] 2. 运行 `./scripts/check-health.sh` 和 `./scripts/query-logs.sh --level error --last 30m`。
- [ ] 3. 更新 `docs/architecture/api-contract.md`（如果新增接口或事件字段）。
- [ ] 4. 不主动执行 `git commit`，由人类完成最终提交。
