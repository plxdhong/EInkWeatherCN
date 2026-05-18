#!/usr/bin/env bash

set -euo pipefail

HOST="${1:-raspiLocal}"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REMOTE_HOME="$(ssh "${HOST}" 'printf %s "$HOME"')"
REMOTE_WORKSPACE="${REMOTE_WORKSPACE:-${REMOTE_HOME}/bunceink}"
REMOTE_VENDOR_DIR="${REMOTE_VENDOR_DIR:-${REMOTE_HOME}/waveshare-c}"
REMOTE_BIN="${REMOTE_BIN:-${REMOTE_HOME}/bin/epdctl}"

printf -v REMOTE_WORKSPACE_Q '%q' "${REMOTE_WORKSPACE}"
printf -v REMOTE_VENDOR_DIR_Q '%q' "${REMOTE_VENDOR_DIR}"
printf -v REMOTE_BIN_Q '%q' "${REMOTE_BIN}"

ensure_remote_vendor() {
  ssh "${HOST}" "REMOTE_VENDOR_DIR=${REMOTE_VENDOR_DIR_Q} bash -s" <<'REMOTE'
set -euo pipefail

if [ -d "${REMOTE_VENDOR_DIR}/lib/e-Paper" ]; then
  exit 0
fi

mkdir -p "$(dirname "${REMOTE_VENDOR_DIR}")"
rm -rf "${HOME}/waveshare-e-paper"

if [ -x "${HOME}/bin/with-proxy" ]; then
  "${HOME}/bin/with-proxy" bash -lc "git clone --depth=1 https://github.com/waveshareteam/e-Paper.git ${HOME}/waveshare-e-paper"
else
  git clone --depth=1 https://github.com/waveshareteam/e-Paper.git "${HOME}/waveshare-e-paper"
fi

rm -rf "${REMOTE_VENDOR_DIR}"
cp -R "${HOME}/waveshare-e-paper/RaspberryPi_JetsonNano/c" "${REMOTE_VENDOR_DIR}"
REMOTE
}

sync_local_sources() {
  COPYFILE_DISABLE=1 COPY_EXTENDED_ATTRIBUTES_DISABLE=1 tar czf - -C "${REPO_ROOT}" native/epdctl | \
    ssh "${HOST}" "rm -rf ${REMOTE_WORKSPACE_Q}/native/epdctl && mkdir -p ${REMOTE_WORKSPACE_Q} && tar xzf - -C ${REMOTE_WORKSPACE_Q}"
}

build_remote_binary() {
  ssh "${HOST}" "REMOTE_WORKSPACE=${REMOTE_WORKSPACE_Q} REMOTE_VENDOR_DIR=${REMOTE_VENDOR_DIR_Q} REMOTE_BIN=${REMOTE_BIN_Q} bash -s" <<'REMOTE'
set -euo pipefail

mkdir -p "$(dirname "${REMOTE_BIN}")"
cd "${REMOTE_WORKSPACE}/native/epdctl"
make clean OUTPUT=./epdctl >/dev/null 2>&1 || true
make OUTPUT=./epdctl VENDOR_DIR="${REMOTE_VENDOR_DIR}"
install -m 0755 ./epdctl "${REMOTE_BIN}"
"${REMOTE_BIN}" info
REMOTE
}

ensure_remote_vendor
sync_local_sources
build_remote_binary
