#!/usr/bin/env bash
# Installs, type checks, lints, checks formatting, tests and builds the web client.
set -euo pipefail
cd "$(dirname "$0")/../src/web"

npm ci --no-audit --no-fund
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
