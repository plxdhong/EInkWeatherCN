#!/usr/bin/env bash

set -euo pipefail

HOST="${1:-raspiLocal}"
REMOTE_RAW_PATH="${REMOTE_RAW_PATH:-/tmp/mock-dashboard.raw}"
printf -v REMOTE_RAW_PATH_Q '%q' "${REMOTE_RAW_PATH}"

cd "$(dirname "$0")/.."
bun run render:mock

scp ./out/mock-dashboard.raw "${HOST}:${REMOTE_RAW_PATH}" >/dev/null
ssh "${HOST}" "timeout 240 stdbuf -oL -eL ~/bin/epdctl display-raw ${REMOTE_RAW_PATH_Q}"
