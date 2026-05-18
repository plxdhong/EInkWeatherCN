#!/usr/bin/env bash

set -euo pipefail

HOST="${1:-raspiLocal}"
REMOTE_DIR="${REMOTE_DIR:-/opt/bunceink}"

cd "$(dirname "$0")/.."
ssh "${HOST}" "sudo mkdir -p '${REMOTE_DIR}' && sudo chown -R \$(id -u):\$(id -g) '${REMOTE_DIR}'"
rsync -az --delete --exclude ".git" --exclude "node_modules" --exclude "out" ./ "${HOST}:${REMOTE_DIR}/"
ssh "${HOST}" "bash '${REMOTE_DIR}/scripts/install_rpi_app.sh'"
