#!/usr/bin/env bash
set -euo pipefail

TARGET_TAG="${1:-${RELEASE_TAG:-}}"

if [[ -z "${TARGET_TAG}" ]]; then
  echo "release tag is required" >&2
  exit 1
fi

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "${SCRIPT_DIR}/../.." && pwd)"
APP_ROOT="$(cd -- "${REPO_ROOT}/.." && pwd)"
STATE_FILE="${APP_ROOT}/state/deploy.env"
ROLLBACK_SCRIPT="${SCRIPT_DIR}/rollback.sh"
SMOKE_IMAGE_URL="${SMOKE_IMAGE_URL:-https://tos-tools.tos-cn-beijing.volces.com/misc/sample.png?x-tos-process=image/format,jpg}"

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

CURRENT_TAG=""
PREVIOUS_TAG=""

if [[ -f "${STATE_FILE}" ]]; then
  # shellcheck disable=SC1090
  source "${STATE_FILE}"
fi

ROLLBACK_TAG=""
if [[ -n "${CURRENT_TAG}" && "${CURRENT_TAG}" != "${TARGET_TAG}" ]]; then
  ROLLBACK_TAG="${CURRENT_TAG}"
elif [[ -n "${PREVIOUS_TAG}" && "${PREVIOUS_TAG}" != "${TARGET_TAG}" ]]; then
  ROLLBACK_TAG="${PREVIOUS_TAG}"
fi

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

run_smoke_test() {
  local attempt
  for attempt in {1..3}; do
    if compose exec -T -e PYTHONPATH=/app backend python scripts/smoke_bytedance_image.py \
      --tool-slug magic-eraser \
      --image-url "${SMOKE_IMAGE_URL}" > /tmp/bytedance-smoke.json 2>&1 &&
      grep -q '"provider": "bytedance"' /tmp/bytedance-smoke.json; then
      return 0
    fi

    cat /tmp/bytedance-smoke.json >&2 || true
    if [[ "${attempt}" -lt 3 ]]; then
      sleep 5
    fi
  done
  return 1
}

write_state() {
  local new_current="$1"
  local new_previous="$2"
  cat > "${STATE_FILE}" <<EOF
CURRENT_TAG=${new_current}
PREVIOUS_TAG=${new_previous}
EOF
}

perform_deploy() {
  export RELEASE_TAG="${TARGET_TAG}"
  local up_args=(-d --remove-orphans --no-build)
  # Runner-side image loading can bypass flaky outbound registry access on the host.
  if [[ "${SKIP_IMAGE_PULL:-0}" == "1" ]]; then
    up_args+=(--pull never)
  else
    # Keep app releases deterministic: only advance the two app images on tag deploys.
    compose pull frontend backend || return 1
  fi
  compose up "${up_args[@]}" || return 1
  wait_for_stack_health || return 1
  wait_for_public_endpoints || return 1
  run_smoke_test || return 1
}

if perform_deploy; then
  NEXT_PREVIOUS_TAG="${PREVIOUS_TAG}"
  if [[ -n "${CURRENT_TAG}" && "${CURRENT_TAG}" != "${TARGET_TAG}" ]]; then
    NEXT_PREVIOUS_TAG="${CURRENT_TAG}"
  fi
  write_state "${TARGET_TAG}" "${NEXT_PREVIOUS_TAG}"
  echo "deployment completed for ${TARGET_TAG}"
  exit 0
fi

echo "deployment failed for ${TARGET_TAG}" >&2

if [[ -n "${ROLLBACK_TAG}" ]]; then
  echo "attempting rollback to ${ROLLBACK_TAG}" >&2
  SKIP_IMAGE_PULL="${SKIP_IMAGE_PULL:-0}" bash "${ROLLBACK_SCRIPT}" "${ROLLBACK_TAG}"
fi

exit 1
