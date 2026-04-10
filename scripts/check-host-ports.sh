#!/usr/bin/env bash
# scripts/check-host-ports.sh — 宿主机端口预检
# [Codex 指令]: 在 docker-compose 启动前运行此脚本，尽早发现宿主机端口冲突。

set -euo pipefail

echo "🔍 检查宿主机端口占用..."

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

resolve_port() {
  local key="$1"
  local default_value="$2"
  local value
  value=$(load_env_value "$key")
  printf "%s" "${value:-$default_value}"
}

compose_project_name() {
  local name
  name=$(docker-compose -f docker-compose.yml -f docker-compose.dev.yml config 2>/dev/null | sed -n 's/^name: //p' | head -n1)
  if [ -n "$name" ]; then
    printf "%s" "$name"
    return
  fi
  basename "$PWD"
}

port_is_valid() {
  local port="$1"
  [[ "$port" =~ ^[0-9]+$ ]] || return 1
  [ "$port" -ge 1 ] && [ "$port" -le 65535 ]
}

docker_port_owners() {
  local port="$1"
  docker ps --format '{{.Names}}	{{.Ports}}' 2>/dev/null | awk -F '\t' -v port="$port" '
    $2 ~ "(^|, )0\\.0\\.0\\.0:" port "->" ||
    $2 ~ "(^|, )\\[::\\]:" port "->" ||
    $2 ~ "(^|, ):::" port "->" {
      print $1
    }
  '
}

print_lsof_owners() {
  local port="$1"
  lsof -nP -iTCP:"$port" -sTCP:LISTEN 2>/dev/null | sed '1d' || true
}

find_seen_entry() {
  local port="$1"
  local item
  if [ "${#SEEN_PORTS[@]}" -eq 0 ]; then
    return 1
  fi
  for item in "${SEEN_PORTS[@]}"; do
    if [ "${item%%|*}" = "$port" ]; then
      printf "%s" "${item#*|}"
      return 0
    fi
  done
  return 1
}

remember_port() {
  local port="$1"
  local label="$2"
  local env_key="$3"
  SEEN_PORTS+=("${port}|${label}|${env_key}")
}

COMPOSE_PROJECT_NAME=$(compose_project_name)
PORT_CHECKS=(
  "frontend:FRONTEND_HOST_PORT:3010"
  "backend:BACKEND_HOST_PORT:8000"
  "payload-cms:PAYLOAD_HOST_PORT:3011"
  "llm-proxy:LITELLM_HOST_PORT:4000"
  "loki:LOKI_HOST_PORT:3100"
  "grafana:GRAFANA_HOST_PORT:3001"
  "postgres:POSTGRES_HOST_PORT:5433"
  "redis:REDIS_HOST_PORT:6380"
)
SEEN_PORTS=()

has_error=false

echo "  当前项目名: ${COMPOSE_PROJECT_NAME}"

for item in "${PORT_CHECKS[@]}"; do
  IFS=":" read -r label env_key default_port <<< "$item"
  port=$(resolve_port "$env_key" "$default_port")

  if ! port_is_valid "$port"; then
    echo "  ❌ ${label} 端口非法: ${env_key}=${port}"
    has_error=true
    continue
  fi

  if seen_entry=$(find_seen_entry "$port"); then
    seen_label="${seen_entry%%|*}"
    seen_env_key="${seen_entry##*|}"
    echo "  ❌ 端口重复配置: ${label}(${env_key}) 和 ${seen_label}(${seen_env_key}) 同时使用 ${port}"
    has_error=true
    continue
  fi

  remember_port "$port" "$label" "$env_key"

done

for item in "${PORT_CHECKS[@]}"; do
  IFS=":" read -r label env_key default_port <<< "$item"
  port=$(resolve_port "$env_key" "$default_port")

  if ! port_is_valid "$port"; then
    continue
  fi

  echo "  • ${label}: localhost:${port} (${env_key})"

  docker_owners=$(docker_port_owners "$port")
  if [ -n "$docker_owners" ]; then
    foreign_owners=$(printf '%s\n' "$docker_owners" | awk -v project="${COMPOSE_PROJECT_NAME}-" 'index($0, project) != 1 { print $0 }')
    if [ -n "$foreign_owners" ]; then
      echo "    ❌ 已被其他容器占用:"
      printf '%s\n' "$foreign_owners" | sed 's/^/      - /'
      has_error=true
      continue
    fi

    echo "    ✅ 已由当前项目容器占用，可复用"
    continue
  fi

  lsof_owners=$(print_lsof_owners "$port")
  if [ -n "$lsof_owners" ]; then
    echo "    ❌ 已被本机进程占用:"
    printf '%s\n' "$lsof_owners" | sed 's/^/      - /'
    has_error=true
    continue
  fi

  echo "    ✅ 可用"
done

if [ "$has_error" = true ]; then
  echo "⚠️ 发现宿主机端口冲突，请修改 .env 中对应的 *_HOST_PORT 后重试"
  exit 1
fi

echo "✅ 宿主机端口检查通过"
