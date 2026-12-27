#!/usr/bin/env bash
# Scans the Git history for secrets, and NuGet and npm packages for known vulnerabilities.
# CodeQL and push protection run through the repository's GitHub settings.
set -euo pipefail
cd "$(dirname "$0")/.."

gitleaks git --redact --no-banner .

dotnet restore Game.slnx --locked-mode
report="$(dotnet package list --project Game.slnx --vulnerable --include-transitive --no-restore --format json)"
if ! jq -e '[.. | .vulnerabilities? // empty | .[]] | length == 0' <<<"$report" >/dev/null; then
  jq '.projects[] | select(.frameworks)' <<<"$report"
  echo "NuGet packages with known vulnerabilities are listed above." >&2
  exit 1
fi

npm audit --prefix src/web --audit-level=high
