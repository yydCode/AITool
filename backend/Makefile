.PHONY: setup check lint typecheck test format check-migrations

VENV ?= .venv
PYTHON ?= $(VENV)/bin/python
RUFF ?= $(VENV)/bin/ruff
MYPY ?= $(VENV)/bin/mypy
PYTEST ?= $(VENV)/bin/pytest
ALEMBIC ?= $(VENV)/bin/alembic

setup:              ## 创建虚拟环境并安装后端依赖
	python3 -m venv $(VENV)
	$(PYTHON) -m pip install --upgrade pip
	$(PYTHON) -m pip install -e ".[dev]"

check:              ## 运行所有检查（Lint + 类型 + 测试）
	@echo "🔍 Ruff 代码检查..."
	$(RUFF) check app/
	@echo "🔍 Mypy 类型检查..."
	$(MYPY) app/ --ignore-missing-imports
	@echo "🔍 Alembic 迁移检查..."
	$(MAKE) check-migrations
	@echo "🔍 运行测试..."
	$(PYTEST) app/tests/ -v
	@echo "✅ 后端检查全部通过！"

lint:               ## 仅 Lint
	$(RUFF) check app/

lint-fix:           ## Lint 并自动修复
	$(RUFF) check app/ --fix

typecheck:          ## 仅类型检查
	$(MYPY) app/ --ignore-missing-imports

test:               ## 仅运行测试
	$(PYTEST) app/tests/ -v

format:             ## 格式化代码
	$(RUFF) format app/

check-migrations:   ## 检查数据库迁移可执行
	DATABASE_URL=sqlite:///./.alembic-check.db $(ALEMBIC) -c alembic.ini upgrade head
