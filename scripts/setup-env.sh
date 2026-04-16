#!/bin/bash
# scripts/setup-env.sh — 一键安装开发和检查依赖
# [Codex 指令]: 新机器首次拉仓库后先执行本脚本，再执行 make check-p0 / make check-all。

set -euo pipefail

echo "⚙️ 准备前端依赖..."
(cd frontend && npm ci)

echo "⚙️ 安装 Playwright 浏览器..."
(cd frontend && npx playwright install)

echo "⚙️ 准备后端虚拟环境与依赖..."
(cd backend && make setup)

echo "⚙️ 配置仓库级 Git hooks..."
git config core.hooksPath .githooks

echo "✅ 环境准备完成"
