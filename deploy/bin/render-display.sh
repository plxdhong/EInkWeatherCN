#!/usr/bin/env bash

set -euo pipefail

MODULE="${1:-auto}"

if [ -f "${HOME}/.config/bunceink/weather.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "${HOME}/.config/bunceink/weather.env"
  set +a
fi

export BUN_INSTALL="${BUN_INSTALL:-${HOME}/.bun}"
export PATH="${BUN_INSTALL}/bin:${PATH}"

APP_DIR="${BUNCEINK_APP_DIR:-/opt/bunceink}"
RAW_GLOB="${BUNCEINK_RAW_GLOB:-${APP_DIR}/out/display-*.raw}"
EPDCTL="${BUNCEINK_EPDCTL:-${HOME}/bin/epdctl}"
BUN_BIN="${BUNCEINK_BUN:-bun}"

cd "${APP_DIR}"
mkdir -p "${APP_DIR}/out"
"${BUN_BIN}" run src/cli/render-display.ts --source live --module "${MODULE}" --out-dir "${APP_DIR}/out"
RAW_PATH="$(ls -t ${RAW_GLOB} | head -n 1)"
timeout 240 stdbuf -oL -eL "${EPDCTL}" display-raw "${RAW_PATH}"
