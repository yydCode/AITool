#!/bin/bash
# scripts/check-contracts.sh — 检查文档契约与代码实现是否一致

set -euo pipefail

echo "🧾 检查 API 契约一致性..."

DOC_FILE="docs/architecture/api-contract.md"
API_DIR="backend/app/api/v1"
MAIN_FILE="backend/app/main.py"
TOOL_SERVICE_FILE="backend/app/services/tool_service.py"

if [ ! -f "$DOC_FILE" ]; then
  echo "  ❌ 缺少契约文档: $DOC_FILE"
  exit 1
fi

if [ ! -f "$MAIN_FILE" ]; then
  echo "  ❌ 缺少后端入口: $MAIN_FILE"
  exit 1
fi

required_doc_patterns=(
  "GET /health"
  "GET /api/v1/tools"
  "GET /api/v1/tools/{slug}"
  "POST /api/v1/tools/{slug}/execute"
  "POST /api/v1/auth/register"
  "POST /api/v1/auth/login"
  "GET /api/v1/users/me"
  "GET /api/v1/users/me/usage"
)

for pattern in "${required_doc_patterns[@]}"; do
  if ! grep -Fq "$pattern" "$DOC_FILE"; then
    echo "  ❌ 契约文档缺少接口声明: $pattern"
    exit 1
  fi
done

required_code_patterns=(
  '@router.get\(""'
  '@router.get\("/{slug}"'
  '@router.post\("/{slug}/execute"'
  '@router.post\("/register"'
  '@router.post\("/login"'
  '@router.get\("/me"'
  '@router.get\("/me/usage"'
)

for pattern in "${required_code_patterns[@]}"; do
  if ! grep -R -Eq "$pattern" "$API_DIR"; then
    echo "  ❌ 代码缺少路由实现: $pattern"
    exit 1
  fi
done

if ! grep -Fq '@app.get("/health")' "$MAIN_FILE"; then
  echo "  ❌ 后端入口缺少 /health 契约实现"
  exit 1
fi

required_sse_events=("start" "delta" "done" "error")
for event_name in "${required_sse_events[@]}"; do
  if ! grep -Fq "\"$event_name\"" "$TOOL_SERVICE_FILE"; then
    echo "  ❌ 工具执行链路未发现 SSE 事件: $event_name"
    exit 1
  fi
done

echo "✅ API 契约与代码实现一致"
