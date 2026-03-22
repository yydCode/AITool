#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${1:-}"

if [[ -z "${ENV_FILE}" || ! -f "${ENV_FILE}" ]]; then
  echo "bootstrap env file is required" >&2
  exit 1
fi

# shellcheck disable=SC1090
source "${ENV_FILE}"

APP_ROOT="${APP_ROOT:-/opt/toolwebsite}"
DEPLOY_USER="${DEPLOY_USER:-deploy}"
SERVER_NAME="${SERVER_NAME:-103.183.3.74}"
FRONTEND_UPSTREAM="${FRONTEND_UPSTREAM:-127.0.0.1:3010}"
BACKEND_UPSTREAM="${BACKEND_UPSTREAM:-127.0.0.1:8011}"
CLIENT_MAX_BODY_SIZE="${CLIENT_MAX_BODY_SIZE:-25m}"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
NGINX_TEMPLATE="${SCRIPT_DIR}/nginx.conf.template"
NGINX_SITE="/etc/nginx/sites-available/toolwebsite-hk-test.conf"
DEPLOY_HOME="/home/${DEPLOY_USER}"

if [[ ! -f "${NGINX_TEMPLATE}" ]]; then
  echo "nginx template not found: ${NGINX_TEMPLATE}" >&2
  exit 1
fi

install -d -m 755 /etc/systemd/resolved.conf.d
cat > /etc/systemd/resolved.conf.d/toolwebsite-dns.conf <<'EOF'
[Resolve]
DNS=1.1.1.1 223.5.5.5 8.8.8.8 223.6.6.6
FallbackDNS=1.0.0.1 8.8.4.4
EOF

install -d -m 755 /etc/docker
cat > /etc/docker/daemon.json <<'EOF'
{
  "dns": ["1.1.1.1", "223.5.5.5", "8.8.8.8", "223.6.6.6"]
}
EOF

ln -sf /run/systemd/resolve/resolv.conf /etc/resolv.conf
systemctl restart systemd-resolved
systemctl restart docker

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y nginx

if ! id -u "${DEPLOY_USER}" >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash "${DEPLOY_USER}"
fi

usermod -aG docker "${DEPLOY_USER}"

install -d -m 700 -o "${DEPLOY_USER}" -g "${DEPLOY_USER}" "${DEPLOY_HOME}/.ssh"
printf '%s\n' "${DEPLOY_AUTHORIZED_KEY}" > "${DEPLOY_HOME}/.ssh/authorized_keys"
chmod 600 "${DEPLOY_HOME}/.ssh/authorized_keys"
chown "${DEPLOY_USER}:${DEPLOY_USER}" "${DEPLOY_HOME}/.ssh/authorized_keys"

install -d -m 755 -o "${DEPLOY_USER}" -g "${DEPLOY_USER}" "${APP_ROOT}"
install -d -m 755 -o "${DEPLOY_USER}" -g "${DEPLOY_USER}" "${APP_ROOT}/current"
install -d -m 755 -o "${DEPLOY_USER}" -g "${DEPLOY_USER}" "${APP_ROOT}/shared"
install -d -m 755 -o "${DEPLOY_USER}" -g "${DEPLOY_USER}" "${APP_ROOT}/state"

if [[ ! -f "${APP_ROOT}/state/deploy.env" ]]; then
  cat > "${APP_ROOT}/state/deploy.env" <<'EOF'
CURRENT_TAG=
PREVIOUS_TAG=
EOF
  chown "${DEPLOY_USER}:${DEPLOY_USER}" "${APP_ROOT}/state/deploy.env"
fi

sed \
  -e "s|__SERVER_NAME__|${SERVER_NAME}|g" \
  -e "s|__FRONTEND_UPSTREAM__|${FRONTEND_UPSTREAM}|g" \
  -e "s|__BACKEND_UPSTREAM__|${BACKEND_UPSTREAM}|g" \
  -e "s|__CLIENT_MAX_BODY_SIZE__|${CLIENT_MAX_BODY_SIZE}|g" \
  "${NGINX_TEMPLATE}" > "${NGINX_SITE}"

ln -sf "${NGINX_SITE}" /etc/nginx/sites-enabled/toolwebsite-hk-test.conf
rm -f /etc/nginx/sites-enabled/default

nginx -t
systemctl enable nginx
systemctl restart nginx

if [[ -n "${GHCR_USERNAME:-}" && -n "${GHCR_TOKEN:-}" ]]; then
  if ! runuser -u "${DEPLOY_USER}" -- env \
    HOME="${DEPLOY_HOME}" \
    GHCR_USERNAME="${GHCR_USERNAME}" \
    GHCR_TOKEN="${GHCR_TOKEN}" \
    bash -lc 'printf "%s" "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USERNAME" --password-stdin'; then
    echo "warning: bootstrap ghcr login failed; deploy workflow will load images directly" >&2
  fi
fi

echo "bootstrap completed for ${SERVER_NAME}"
