#!/usr/bin/env bash

set -euo pipefail

HOST="${1:-raspiLocal}"
REMOTE_HOME="$(ssh "${HOST}" 'printf %s "$HOME"')"
REMOTE_VENDOR_DIR="${REMOTE_VENDOR_DIR:-${REMOTE_HOME}/waveshare-c}"
REMOTE_RAW_PATH="${REMOTE_RAW_PATH:-/tmp/epdctl-white.raw}"
REMOTE_BIN="${REMOTE_BIN:-${REMOTE_HOME}/bin/epdctl}"

printf -v REMOTE_VENDOR_DIR_Q '%q' "${REMOTE_VENDOR_DIR}"
printf -v REMOTE_RAW_PATH_Q '%q' "${REMOTE_RAW_PATH}"
printf -v REMOTE_BIN_Q '%q' "${REMOTE_BIN}"

ssh "${HOST}" "REMOTE_VENDOR_DIR=${REMOTE_VENDOR_DIR_Q} REMOTE_RAW_PATH=${REMOTE_RAW_PATH_Q} REMOTE_BIN=${REMOTE_BIN_Q} bash -s" <<'REMOTE'
set -euo pipefail

printf '\n[1/4] epdctl info\n'
"${REMOTE_BIN}" info

printf '\n[2/4] display-bmp official sample\n'
timeout 240 stdbuf -oL -eL "${REMOTE_BIN}" display-bmp "${REMOTE_VENDOR_DIR}/pic/7in3e.bmp"

printf '\n[3/4] display-raw generated white frame\n'
python3 - <<'PY'
import os
from pathlib import Path
Path(os.environ["REMOTE_RAW_PATH"]).write_bytes(bytes([0x11]) * 192000)
PY
timeout 240 stdbuf -oL -eL "${REMOTE_BIN}" display-raw "${REMOTE_RAW_PATH}"

printf '\n[4/4] clear white\n'
timeout 240 stdbuf -oL -eL "${REMOTE_BIN}" clear white
REMOTE
