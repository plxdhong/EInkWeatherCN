#!/usr/bin/env bash

set -euo pipefail

HOST="${1:-raspiLocal}"
RUN_DEMO="${RUN_DEMO:-1}"
WORKDIR_REMOTE="${WORKDIR_REMOTE:-\$HOME/waveshare-c}"
REPO_URL="https://github.com/waveshareteam/e-Paper.git"

TMP_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "${TMP_DIR}"
}
trap cleanup EXIT

echo "[1/5] Cloning official Waveshare repository locally"
git clone --depth=1 "${REPO_URL}" "${TMP_DIR}/e-Paper" >/dev/null

echo "[2/5] Syncing RaspberryPi_JetsonNano/c to ${HOST}:${WORKDIR_REMOTE}"
tar czf - -C "${TMP_DIR}/e-Paper/RaspberryPi_JetsonNano" c | \
  ssh "${HOST}" "rm -rf ${WORKDIR_REMOTE} && mkdir -p ${WORKDIR_REMOTE} && tar xzf - -C ${WORKDIR_REMOTE} --strip-components=1"

echo "[3/5] Installing remote build dependency if needed"
ssh "${HOST}" 'dpkg -s liblgpio-dev >/dev/null 2>&1 || (sudo apt-get update && sudo apt-get install -y liblgpio-dev)'

echo "[4/5] Building official epd7in3e demo"
ssh "${HOST}" "cd ${WORKDIR_REMOTE} && make clean >/dev/null 2>&1 || true && make -j4 EPD=epd7in3e RPI"

if [[ "${RUN_DEMO}" == "1" ]]; then
  echo "[5/5] Running demo with line-buffered output"
  ssh "${HOST}" "cd ${WORKDIR_REMOTE} && timeout 120s stdbuf -oL -eL ./epd"
else
  echo "[5/5] Skipping runtime demo because RUN_DEMO=${RUN_DEMO}"
fi
