#!/usr/bin/env bash

set -euo pipefail

APP_DIR="${BUNCEINK_APP_DIR:-/opt/bunceink}"
ENV_DIR="${HOME}/.config/bunceink"
ENV_FILE="${ENV_DIR}/weather.env"
PROXY_ENV_FILE="${HOME}/.config/proxy/proxy.env"
SYSTEMD_USER_DIR="${HOME}/.config/systemd/user"
DEFAULT_PROXY_HOST="${BUNCEINK_PROXY_HOST:-192.168.31.168}"
DEFAULT_PROXY_PORT="${BUNCEINK_PROXY_PORT:-1082}"
DEFAULT_HTTP_PROXY="http://${DEFAULT_PROXY_HOST}:${DEFAULT_PROXY_PORT}"
DEFAULT_ALL_PROXY="socks5h://${DEFAULT_PROXY_HOST}:${DEFAULT_PROXY_PORT}"
DEPS_STAMP_FILE="${APP_DIR}/node_modules/.bunceink-deps.sha256"

mkdir -p "${ENV_DIR}" "${SYSTEMD_USER_DIR}" "${APP_DIR}/out"

if [ ! -f "${ENV_FILE}" ]; then
  cat > "${ENV_FILE}" <<ENV
BUNCEINK_APP_DIR=/opt/bunceink
BUNCEINK_EPDCTL=${HOME}/bin/epdctl
BUN_INSTALL=${HOME}/.bun
ENV
fi

ensure_env_key() {
  local key="$1"
  local value="$2"
  if ! grep -q "^${key}=" "${ENV_FILE}"; then
    printf '%s=%s\n' "${key}" "${value}" >> "${ENV_FILE}"
  fi
}

ensure_env_key "BUNCEINK_APP_DIR" "/opt/bunceink"
ensure_env_key "BUNCEINK_EPDCTL" "${HOME}/bin/epdctl"
ensure_env_key "BUN_INSTALL" "${HOME}/.bun"

remove_runtime_proxy_keys() {
  local key
  for key in HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy NO_PROXY no_proxy; do
    if grep -q "^${key}=" "${ENV_FILE}"; then
      sed -i.bak "/^${key}=/d" "${ENV_FILE}"
      rm -f "${ENV_FILE}.bak"
    fi
  done
}

if [ "${BUNCEINK_RUNTIME_PROXY:-0}" != "1" ]; then
  remove_runtime_proxy_keys
fi

if grep -q "^BUNCEINK_EPDCTL=/home/pi/bin/epdctl$" "${ENV_FILE}" \
  && [ ! -x "/home/pi/bin/epdctl" ] \
  && [ -x "${HOME}/bin/epdctl" ]; then
  sed -i "s#^BUNCEINK_EPDCTL=.*#BUNCEINK_EPDCTL=${HOME}/bin/epdctl#" "${ENV_FILE}"
fi

set -a
# shellcheck disable=SC1090
. "${ENV_FILE}"
set +a

export BUN_INSTALL="${BUN_INSTALL:-${HOME}/.bun}"
export PATH="${BUN_INSTALL}/bin:${PATH}"

load_install_proxy() {
  if [ -f "${PROXY_ENV_FILE}" ]; then
    set -a
    # shellcheck disable=SC1090
    . "${PROXY_ENV_FILE}"
    set +a
  else
    export HTTP_PROXY="${HTTP_PROXY:-${DEFAULT_HTTP_PROXY}}"
    export HTTPS_PROXY="${HTTPS_PROXY:-${DEFAULT_HTTP_PROXY}}"
    export ALL_PROXY="${ALL_PROXY:-${DEFAULT_ALL_PROXY}}"
    export http_proxy="${http_proxy:-${HTTP_PROXY}}"
    export https_proxy="${https_proxy:-${HTTPS_PROXY}}"
    export all_proxy="${all_proxy:-${ALL_PROXY}}"
  fi
}

with_install_proxy() {
  (
    load_install_proxy
    "$@"
  )
}

sudo_with_install_proxy() {
  (
    load_install_proxy
    sudo env \
      HTTP_PROXY="${HTTP_PROXY:-}" \
      HTTPS_PROXY="${HTTPS_PROXY:-}" \
      ALL_PROXY="${ALL_PROXY:-}" \
      http_proxy="${http_proxy:-${HTTP_PROXY:-}}" \
      https_proxy="${https_proxy:-${HTTPS_PROXY:-}}" \
      all_proxy="${all_proxy:-${ALL_PROXY:-}}" \
      "$@"
  )
}

ensure_bun() {
  if command -v bun >/dev/null 2>&1; then
    return
  fi

  if ! command -v curl >/dev/null 2>&1; then
    echo "curl is required to install Bun." >&2
    exit 1
  fi

  echo "Bun not found; installing Bun into ${BUN_INSTALL}..."
  with_install_proxy bash -c 'curl -fsSL https://bun.sh/install | bash'
  export PATH="${BUN_INSTALL}/bin:${PATH}"

  if ! command -v bun >/dev/null 2>&1; then
    echo "Bun installation finished, but bun is still not available in PATH." >&2
    exit 1
  fi
}

has_chinese_font() {
  [ -f "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc" ] && return 0
  [ -f "/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc" ] && return 0
  [ -f "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc" ] && return 0
  [ -f "${APP_DIR}/assets/fonts/NotoSansCJKsc-Regular.otf" ] && return 0
  return 1
}

ensure_chinese_font() {
  if has_chinese_font; then
    return
  fi

  if ! command -v apt-get >/dev/null 2>&1 || ! command -v sudo >/dev/null 2>&1; then
    echo "No Chinese font found, and apt-get/sudo is unavailable. Install fonts-noto-cjk or set WEATHER_FONT_PATH." >&2
    exit 1
  fi

  echo "Chinese font not found; installing fonts-noto-cjk..."
  sudo_with_install_proxy apt-get update
  sudo_with_install_proxy DEBIAN_FRONTEND=noninteractive apt-get install -y fonts-noto-cjk

  if ! has_chinese_font; then
    echo "Installed fonts-noto-cjk, but no supported Chinese font path was found. Set WEATHER_FONT_PATH manually." >&2
    exit 1
  fi
}

dependency_hash() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum package.json bun.lock | sha256sum | awk '{print $1}'
  else
    shasum -a 256 package.json bun.lock | shasum -a 256 | awk '{print $1}'
  fi
}

ensure_node_dependencies() {
  local current_hash=""
  local installed_hash=""

  current_hash="$(dependency_hash)"
  if [ -f "${DEPS_STAMP_FILE}" ]; then
    installed_hash="$(cat "${DEPS_STAMP_FILE}")"
  fi

  if [ -f "${APP_DIR}/node_modules/@resvg/resvg-js/package.json" ] \
    && [ "${installed_hash}" = "${current_hash}" ] \
    && [ "${BUNCEINK_FORCE_BUN_INSTALL:-0}" != "1" ]; then
    echo "Bun dependencies are already installed; skipping bun install."
    return
  fi

  echo "Installing Bun dependencies with install-time proxy..."
  with_install_proxy bun install --production
  mkdir -p "$(dirname "${DEPS_STAMP_FILE}")"
  printf '%s\n' "${current_hash}" > "${DEPS_STAMP_FILE}"
}

ensure_bun
ensure_chinese_font

cd "${APP_DIR}"
ensure_node_dependencies
chmod +x deploy/bin/render-display.sh
bun run src/cli/generate-systemd.ts --out-dir deploy/systemd/generated

cp deploy/systemd/bunceink-display-boot.service "${SYSTEMD_USER_DIR}/"
cp deploy/systemd/generated/*.service "${SYSTEMD_USER_DIR}/"
cp deploy/systemd/generated/*.timer "${SYSTEMD_USER_DIR}/"

systemctl --user daemon-reload
systemctl --user enable --now bunceink-display-boot.service
for timer in "${SYSTEMD_USER_DIR}"/bunceink-display-*.timer; do
  systemctl --user enable --now "$(basename "${timer}")"
done
systemctl --user list-timers 'bunceink-display-*' --no-pager
