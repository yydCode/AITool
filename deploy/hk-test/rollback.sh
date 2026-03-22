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

set -a
# shellcheck disable=SC1091
source ./.env
set +a

export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-aitool-hk-test}"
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

compose pull frontend backend
compose up -d --remove-orphans --no-build
./scripts/check-health.sh
verify_public_endpoints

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
