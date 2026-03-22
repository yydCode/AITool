#!/bin/bash
# scripts/query-logs.sh — Codex 可调用的日志查询工具

set -euo pipefail

compose_cmd() {
  if command -v docker-compose >/dev/null 2>&1; then
    echo "docker-compose"
    return
  fi

  echo "docker compose"
}

if [ -z "${LOKI_URL:-}" ]; then
  if [ -f ".env" ]; then
    loki_host_port=$(grep -E '^LOKI_HOST_PORT=' .env | tail -n1 | cut -d= -f2-)
    loki_host_port="${loki_host_port%\"}"
    loki_host_port="${loki_host_port#\"}"
  else
    loki_host_port=""
  fi
  LOKI_URL="http://localhost:${loki_host_port:-3100}"
fi
LIMIT="${LIMIT:-50}"
LAST="${LAST:-30m}"

LEVEL=""
TOOL=""
REQUEST_ID=""
SLOW_MS=""
RAW=false

usage() {
  echo "用法: $0 [选项]"
  echo "  --level <level>        按日志级别过滤 (error, warning, info)"
  echo "  --tool <slug>          按工具 slug 过滤"
  echo "  --request-id <id>      按请求 ID 追踪全链路"
  echo "  --slow <ms>            查看慢请求 (latency_ms >= ms)"
  echo "  --last <duration>      时间范围 (如 30m, 1h, 24h)"
  echo "  --raw                  查看原始 docker 日志（不依赖 Loki）"
  echo "  --help                 显示帮助"
}

fallback_docker_logs() {
  local pattern="${1:-}"
  local compose_bin
  compose_bin="$(compose_cmd)"
  if [ -n "$pattern" ]; then
    $compose_bin logs --tail=200 backend frontend 2>/dev/null | grep -i "$pattern" || echo "无匹配日志"
  else
    $compose_bin logs --tail=200 backend frontend 2>/dev/null || true
  fi
}

duration_to_seconds() {
  python3 - "$1" <<'PY'
import re
import sys

value = sys.argv[1].strip()
pattern = re.compile(r"(\d+)([smhd])")
units = {"s": 1, "m": 60, "h": 3600, "d": 86400}
total = 0
for amount, unit in pattern.findall(value):
    total += int(amount) * units[unit]

print(total if total > 0 else 1800)
PY
}

time_range_ns() {
  local seconds="$1"
  python3 - "$seconds" <<'PY'
import sys
import time

seconds = int(sys.argv[1])
end_ns = int(time.time() * 1_000_000_000)
start_ns = end_ns - seconds * 1_000_000_000
print(start_ns)
print(end_ns)
PY
}

print_loki_lines() {
  python3 -c '
import json
import sys

try:
    payload = json.load(sys.stdin)
except Exception:
    print("查询失败，请确认 Loki 服务正常运行")
    raise SystemExit(1)

results = payload.get("data", {}).get("result", [])
if not results:
    print("无匹配日志")
    raise SystemExit(0)

for result in results:
    for _, line in result.get("values", []):
        print(line)
'
}

filter_slow_logs() {
  local threshold="$1"
  python3 - "$threshold" <<'PY'
import json
import sys

threshold = int(sys.argv[1])
for raw in sys.stdin:
    line = raw.strip()
    if not line:
        continue
    try:
        data = json.loads(line)
    except Exception:
        continue
    latency = data.get("latency_ms")
    if isinstance(latency, int) and latency >= threshold:
        print(json.dumps(data, ensure_ascii=False))
PY
}

while [ $# -gt 0 ]; do
  case "$1" in
    --level)
      LEVEL="${2:-}"
      shift 2
      ;;
    --tool)
      TOOL="${2:-}"
      shift 2
      ;;
    --request-id)
      REQUEST_ID="${2:-}"
      shift 2
      ;;
    --slow)
      SLOW_MS="${2:-}"
      shift 2
      ;;
    --last)
      LAST="${2:-30m}"
      shift 2
      ;;
    --raw)
      RAW=true
      shift
      ;;
    --help)
      usage
      exit 0
      ;;
    *)
      echo "未知参数: $1"
      usage
      exit 1
      ;;
  esac
done

if $RAW; then
  fallback_docker_logs ""
  exit 0
fi

query=""
fallback_pattern=""
if [ -n "$LEVEL" ]; then
  query="{compose_service=~\".+\"} |= \"$LEVEL\""
  fallback_pattern="$LEVEL"
elif [ -n "$TOOL" ]; then
  query="{compose_service=\"backend\"} |= \"$TOOL\""
  fallback_pattern="$TOOL"
elif [ -n "$REQUEST_ID" ]; then
  query="{compose_service=~\".+\"} |= \"$REQUEST_ID\""
  fallback_pattern="$REQUEST_ID"
elif [ -n "$SLOW_MS" ]; then
  query="{compose_service=\"backend\"} |= \"latency_ms\""
  fallback_pattern="latency"
else
  usage
  exit 1
fi

if ! curl -sf "$LOKI_URL/ready" > /dev/null 2>&1; then
  fallback_docker_logs "$fallback_pattern"
  exit 0
fi

seconds="$(duration_to_seconds "$LAST")"
range="$(time_range_ns "$seconds")"
start_ns="$(echo "$range" | sed -n '1p')"
end_ns="$(echo "$range" | sed -n '2p')"

result="$(curl -sG "$LOKI_URL/loki/api/v1/query_range" \
  --data-urlencode "query=$query" \
  --data-urlencode "limit=$LIMIT" \
  --data-urlencode "start=$start_ns" \
  --data-urlencode "end=$end_ns")"

if [ -n "$SLOW_MS" ]; then
  echo "$result" | print_loki_lines | filter_slow_logs "$SLOW_MS"
else
  echo "$result" | print_loki_lines
fi
