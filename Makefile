.PHONY: setup dev dev-down preflight-ports check-p0 check-p1 check-all check-frontend check-backend logs health ui-verify gc-check doc-check memory-new memory-check new-tool smoke-bytedance help

# === 开发 ===
dev: preflight-ports ## 启动开发环境（含可观测性堆栈）
	docker-compose -f docker-compose.yml -f docker-compose.dev.yml up --build

dev-down:           ## 停止开发环境
	docker-compose -f docker-compose.yml -f docker-compose.dev.yml down

preflight-ports:    ## 启动前检查宿主机端口冲突
	./scripts/check-host-ports.sh

# === 环境 ===
setup:              ## 一键准备开发与检查环境
	./scripts/setup-env.sh

# === 检查（P0/P1 分级） ===
check-p0:           ## P0 阻断检查：类型/Lint/单测/契约/文档
	@echo "🔍 P0 前端检查..."
	cd frontend && npm run check:types && npm run check:lint && npm run check:i18n && npm run check:test
	@echo "🔍 P0 后端检查..."
	cd backend && make check
	@echo "🔍 P0 契约检查..."
	./scripts/check-contracts.sh
	@echo "🔍 P0 项目记忆检查..."
	./scripts/check-memory.sh
	@echo "🔍 P0 文档引用检查..."
	./scripts/check-docs.sh
	@echo "✅ P0 全部通过"

check-p1:           ## P1 非阻断检查：UI 自动验证与扩展回归
	@echo "🔍 P1 UI 自动验证..."
	cd frontend && npm run verify:ui
	@echo "✅ P1 全部通过"

check-all:          ## 运行 P0 + P1 全套检查
	$(MAKE) check-p0
	$(MAKE) check-p1

check-frontend:     ## 仅检查前端 P0
	cd frontend && npm run check:types && npm run check:lint && npm run check:test

check-backend:      ## 仅检查后端
	cd backend && make check

# === 可观测性 ===
logs:               ## 查看最近错误日志
	./scripts/query-logs.sh --level error --last 30m

health:             ## 检查所有服务健康状态
	./scripts/check-health.sh

# === UI ===
ui-verify:          ## 单独运行 UI 验证
	cd frontend && npm run verify:ui

# === 维护 ===
gc-check:           ## 检测潜在的技术债
	@echo "🗑️ 检测前端技术债..."
	cd frontend && npx knip --no-exit-code 2>/dev/null || true
	@echo "🗑️ 检测后端死代码..."
	cd backend && python -m vulture app/ --min-confidence 80 2>/dev/null || true
	@echo "📊 检测完成，请根据结果创建清理任务"

doc-check:          ## 检查文档引用是否有效
	./scripts/check-docs.sh

memory-new:         ## 创建新的项目记忆条目（示例: make memory-new ARGS="--slug demo --title '标题' --summary '摘要' --scope 'frontend'"）
	./scripts/create-memory-entry.sh $(ARGS)

memory-check:       ## 校验当前改动是否包含合规的项目记忆记录
	./scripts/check-memory.sh

# === 引导 ===
new-tool:           ## 打印「添加新工具」标准流程
	@cat docs/guides/new-tool.md

smoke-bytedance:    ## 运行字节官方图片 API 烟雾测试（示例: make smoke-bytedance ARGS="--image-file /tmp/demo.png"）
	cd backend && PYTHONPATH=. .venv/bin/python scripts/smoke_bytedance_image.py $(ARGS)

help:               ## 显示所有可用命令
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'
