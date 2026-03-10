#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
BOARD_MD="${WORKSPACE_DIR}/BOARD.md"
BOARD_HTML="${WORKSPACE_DIR}/BOARD.html"
GENERATOR="${SCRIPT_DIR}/generate-board.js"
SUMMARY_GENERATOR="${SCRIPT_DIR}/generate-discord-summary.js"
DOCS_DIR="${WORKSPACE_DIR}/docs"
DOCS_INDEX="${DOCS_DIR}/index.html"
PINNED_MD="${WORKSPACE_DIR}/DISCORD_PINNED.md"

if [[ ! -f "${BOARD_MD}" ]]; then
  echo "Missing ${BOARD_MD}" >&2
  exit 1
fi

if [[ ! -f "${BOARD_HTML}" || ! -f "${DOCS_INDEX}" || ! -f "${PINNED_MD}" || "${BOARD_MD}" -nt "${BOARD_HTML}" || "${GENERATOR}" -nt "${BOARD_HTML}" || "${SUMMARY_GENERATOR}" -nt "${PINNED_MD}" || /root/.openclaw/openclaw.json -nt "${BOARD_HTML}" || /root/.openclaw/openclaw.json -nt "${PINNED_MD}" ]]; then
  node "${GENERATOR}"
  mkdir -p "${DOCS_DIR}"
  cp "${BOARD_HTML}" "${DOCS_INDEX}"
  : > "${DOCS_DIR}/.nojekyll"
  node "${SUMMARY_GENERATOR}"
  echo "Board refreshed."
else
  echo "Board unchanged."
fi
