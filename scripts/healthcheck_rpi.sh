#!/usr/bin/env bash

set -euo pipefail

HOST="${1:-raspiLocal}"
REMOTE_DIR="${REMOTE_DIR:-/opt/bunceink}"

ssh "${HOST}" "
set -e
export BUN_INSTALL=\"\${BUN_INSTALL:-\${HOME}/.bun}\"
export PATH=\"\${BUN_INSTALL}/bin:\${PATH}\"
hostname
date
command -v bun
test -x ~/bin/epdctl
cd '${REMOTE_DIR}'
bun test src/app src/modules || true
bun run src/cli/render-display.ts --source mock --module weather.morning --out-dir /tmp/bunceink-healthcheck
test -f /tmp/bunceink-healthcheck/display-mock-weather-morning.raw
systemctl --user list-timers 'bunceink-display-*' --no-pager
"
