#!/usr/bin/env bash

set -euo pipefail

HOST="${1:-raspiLocal}"
SOURCE="${2:-auto}"
MODE="${3:-auto}"
REMOTE_RAW_PATH="${REMOTE_RAW_PATH:-/tmp/weather-dashboard.raw}"

printf -v REMOTE_RAW_PATH_Q '%q' "${REMOTE_RAW_PATH}"

cd "$(dirname "$0")/.."
bun run src/cli/render-weather.ts --source "${SOURCE}" --mode "${MODE}"

if [ "${SOURCE}" = "live" ]; then
  RAW_FILE="./out/weather-live.raw"
else
  RAW_FILE="./out/weather-mock.raw"
  if [ ! -f "${RAW_FILE}" ] && [ -f "./out/weather-live.raw" ]; then
    RAW_FILE="./out/weather-live.raw"
  fi
fi

scp "${RAW_FILE}" "${HOST}:${REMOTE_RAW_PATH}" >/dev/null
ssh "${HOST}" "timeout 240 stdbuf -oL -eL ~/bin/epdctl display-raw ${REMOTE_RAW_PATH_Q}"
