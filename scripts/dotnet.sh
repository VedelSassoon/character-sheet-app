#!/usr/bin/env bash
# Restores, builds, checks formatting and runs every .NET test.
set -euo pipefail
cd "$(dirname "$0")/.."

dotnet restore Game.slnx --locked-mode
dotnet build Game.slnx --no-restore
dotnet format Game.slnx --no-restore --verify-no-changes
dotnet test --solution Game.slnx --no-build
