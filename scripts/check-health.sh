#!/bin/bash
# scripts/check-health.sh — 服务健康检查
# [Codex 指令]: 在修改代码后运行此脚本确认所有服务正常。

echo "🔍 检查服务健康状态..."

load_env_value() {
  local key="$1"
  local val="${!key:-}"
  if [ -n "$val" ]; then
    printf "%s" "$val"
    return
  fi

  if [ -f ".env" ]; then
    val=$(grep -E "^${key}=" .env | tail -n1 | cut -d= -f2-)
    val="${val%\"}"
    val="${val#\"}"
    printf "%s" "$val"
  fi
}

check_service() {
  local name="$1"
  local url="$2"
  local expected_codes="$3"
  local auth_header="${4:-}"
  local code
  local curl_exit

  if [ -n "$auth_header" ]; then
    code=$(curl -s -o /dev/null -w "%{http_code}" -H "$auth_header" "$url" 2>/dev/null)
    curl_exit=$?
  else
    code=$(curl -s -o /dev/null -w "%{http_code}" "$url" 2>/dev/null)
    curl_exit=$?
  fi

  if [ "$curl_exit" -ne 0 ] || [ -z "$code" ]; then
    code="000"
  fi

  if [[ " ${expected_codes} " == *" ${code} "* ]]; then
    echo "  ✅ $name"
    return 0
  fi

  echo "  ❌ $name — 不可达 ($url, code=$code)"
  return 1
}

all_ok=true

check_service "frontend" "http://localhost:3000" "200" || all_ok=false
check_service "backend" "http://localhost:8000/health" "200" || all_ok=false
check_service "backend-tools" "http://localhost:8000/api/v1/tools" "200" || all_ok=false

litellm_master_key=$(load_env_value "LITELLM_MASTER_KEY")
if [ -n "$litellm_master_key" ]; then
  check_service "llm-proxy" "http://localhost:4000/health" "200" "Authorization: Bearer $litellm_master_key" || all_ok=false
else
  # LiteLLM 开启鉴权时 /health 可能返回 401，此时也视为服务可达。
  check_service "llm-proxy" "http://localhost:4000/health" "200 401" || all_ok=false
fi

check_service "loki" "http://localhost:3100/ready" "200" || all_ok=false
check_service "grafana" "http://localhost:3001/api/health" "200" || all_ok=false

if $all_ok; then
  echo "✅ 所有服务正常"
else
  echo "⚠️ 存在异常服务，请检查 docker-compose logs"
  exit 1
fi
