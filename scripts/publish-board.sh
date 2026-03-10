#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
SSH_KEY="/root/.ssh/id_ed25519_openclawtask"

if [[ ! -f "${SSH_KEY}" ]]; then
  echo "Missing SSH key ${SSH_KEY}" >&2
  exit 1
fi

if ! git -C "${WORKSPACE_DIR}" remote get-url origin >/dev/null 2>&1; then
  echo "Missing git remote 'origin' for ${WORKSPACE_DIR}" >&2
  echo "Set it first, for example:" >&2
  echo "  git -C ${WORKSPACE_DIR} remote add origin <your-github-repo-url>" >&2
  exit 1
fi

bash "${SCRIPT_DIR}/update-board.sh"

git -C "${WORKSPACE_DIR}" add BOARD.md BOARD.html DISCORD_PINNED.md docs/index.html docs/.nojekyll scripts/

if git -C "${WORKSPACE_DIR}" diff --cached --quiet; then
  echo "No board changes to publish."
  exit 0
fi

git -C "${WORKSPACE_DIR}" commit -m "Update board publish artifacts"
GIT_SSH_COMMAND="ssh -i ${SSH_KEY} -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new" \
  git -C "${WORKSPACE_DIR}" push origin HEAD
