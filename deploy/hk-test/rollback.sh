#!/usr/bin/env bash
set -euo pipefail

ROLLBACK_TAG="${1:-}"

if [[ -z "${ROLLBACK_TAG}" ]]; then
  echo "rollback tag is required" >&2
  exit 1
fi

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "${SCRIPT_DIR}/../.." && pwd)"
APP_ROOT="$(cd -- "${REPO_ROOT}/.." && pwd)"
STATE_FILE="${APP_ROOT}/state/deploy.env"

cd "${REPO_ROOT}"

if [[ ! -f ".env" ]]; then
  echo ".env is required in ${REPO_ROOT}" >&2
  exit 1
fi

load_env_value() {
  local key="$1"
  local line
  line="$(grep -E "^${key}=" .env | tail -n 1 || true)"
  printf '%s' "${line#*=}"
}

export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-$(load_env_value COMPOSE_PROJECT_NAME)}"
export NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-$(load_env_value NEXT_PUBLIC_SITE_URL)}"
export NEXT_PUBLIC_API_BASE_URL="${NEXT_PUBLIC_API_BASE_URL:-$(load_env_value NEXT_PUBLIC_API_BASE_URL)}"
export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-aitool-hk-test}"
export NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-http://localhost:3010}"
export NEXT_PUBLIC_API_BASE_URL="${NEXT_PUBLIC_API_BASE_URL:-http://localhost:8000}"
export RELEASE_TAG="${ROLLBACK_TAG}"

compose() {
  docker compose \
    --env-file .env \
    -f docker-compose.yml \
    -f deploy/hk-test/docker-compose.image.yml \
    -f deploy/hk-test/docker-compose.localhost.yml \
    "$@"
}

verify_public_endpoints() {
  curl --fail --silent --show-error "${NEXT_PUBLIC_SITE_URL}/health" >/dev/null
  curl --fail --silent --show-error "${NEXT_PUBLIC_API_BASE_URL}/api/v1/tools" >/dev/null
}

wait_for_stack_health() {
  local attempt
  for attempt in {1..24}; do
    if ./scripts/check-health.sh; then
      return 0
    fi
    sleep 5
  done
  return 1
}

wait_for_public_endpoints() {
  local attempt
  for attempt in {1..24}; do
    if verify_public_endpoints; then
      return 0
    fi
    sleep 5
  done
  return 1
}

up_args=(-d --remove-orphans --no-build)
if [[ "${SKIP_IMAGE_PULL:-0}" == "1" ]]; then
  up_args+=(--pull never)
else
  compose pull frontend backend
fi

compose up "${up_args[@]}"
wait_for_stack_health
wait_for_public_endpoints

if [[ -f "${STATE_FILE}" ]]; then
  CURRENT_TAG="${ROLLBACK_TAG}" python3 - <<'PY' "${STATE_FILE}"
from pathlib import Path
import os
import sys

path = Path(sys.argv[1])
current = os.environ["CURRENT_TAG"]
values: dict[str, str] = {}
if path.exists():
    for raw in path.read_text().splitlines():
        if "=" in raw:
            key, value = raw.split("=", 1)
            values[key] = value
values["CURRENT_TAG"] = current
path.write_text("".join(f"{key}={value}\n" for key, value in values.items()))
PY
fi

echo "rolled back to ${ROLLBACK_TAG}"
