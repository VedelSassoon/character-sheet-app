#!/usr/bin/env bash
# Lints scripts and workflows, and tests the Claude Code hooks.
set -euo pipefail
cd "$(dirname "$0")/.."

shellcheck scripts/*.sh
actionlint

if grep -rnE '^[[:space:]]*(- )?uses:' .github/workflows | grep -vE 'uses: (\./|[^@[:space:]]+@[0-9a-f]{40}( |$))'; then
  echo "Pin the actions above to a full commit SHA." >&2
  exit 1
fi

node --test .claude/hooks/*.test.mjs
