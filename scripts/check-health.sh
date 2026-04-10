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

frontend_host_port=$(load_env_value "FRONTEND_HOST_PORT")
if [ -n "$frontend_host_port" ]; then
  frontend_url="http://localhost:${frontend_host_port}"
else
  frontend_url=$(load_env_value "NEXT_PUBLIC_SITE_URL")
  frontend_url="${frontend_url:-http://localhost:3010}"
fi
backend_host_port=$(load_env_value "BACKEND_HOST_PORT")
backend_host_port="${backend_host_port:-8000}"
litellm_host_port=$(load_env_value "LITELLM_HOST_PORT")
litellm_host_port="${litellm_host_port:-4000}"
loki_host_port=$(load_env_value "LOKI_HOST_PORT")
loki_host_port="${loki_host_port:-3100}"
grafana_host_port=$(load_env_value "GRAFANA_HOST_PORT")
grafana_host_port="${grafana_host_port:-3001}"
payload_host_port=$(load_env_value "PAYLOAD_HOST_PORT")
payload_host_port="${payload_host_port:-3011}"

check_service "frontend" "$frontend_url" "200" || all_ok=false
check_service "backend" "http://localhost:${backend_host_port}/health" "200" || all_ok=false
check_service "backend-tools" "http://localhost:${backend_host_port}/api/v1/tools" "200" || all_ok=false

litellm_master_key=$(load_env_value "LITELLM_MASTER_KEY")
if [ -n "$litellm_master_key" ]; then
  check_service "llm-proxy" "http://localhost:${litellm_host_port}/health" "200" "Authorization: Bearer $litellm_master_key" || all_ok=false
else
  # LiteLLM 开启鉴权时 /health 可能返回 401，此时也视为服务可达。
  check_service "llm-proxy" "http://localhost:${litellm_host_port}/health" "200 401" || all_ok=false
fi

check_service "loki" "http://localhost:${loki_host_port}/ready" "200" || all_ok=false
check_service "grafana" "http://localhost:${grafana_host_port}/api/health" "200" || all_ok=false
check_service "payload-cms" "http://localhost:${payload_host_port}" "200 302" || all_ok=false

if $all_ok; then
  echo "✅ 所有服务正常"
else
  echo "⚠️ 存在异常服务，请检查 docker-compose logs"
  exit 1
fi
