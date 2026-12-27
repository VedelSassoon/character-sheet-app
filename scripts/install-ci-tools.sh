#!/usr/bin/env bash
# Installs the pinned Linux x64 tools that GitHub's runners don't include. CI only.
# Usage: install-ci-tools.sh <tool>...
set -euo pipefail

bin="${RUNNER_TEMP:?This script runs only in GitHub Actions}/bin"
mkdir -p "$bin"

install_tool() {
  local name="$1" url="$2" sha256="$3" archive
  archive="$(mktemp)"
  curl -fsSL --retry 3 -o "$archive" "$url"
  echo "$sha256  $archive" | sha256sum --check --quiet
  tar -xzf "$archive" -C "$bin" "$name"
  rm "$archive"
}

for tool in "$@"; do
  case "$tool" in
    actionlint)
      install_tool actionlint \
        https://github.com/rhysd/actionlint/releases/download/v1.7.12/actionlint_1.7.12_linux_amd64.tar.gz \
        8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8
      ;;
    gitleaks)
      install_tool gitleaks \
        https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz \
        551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
      ;;
    *)
      echo "Unknown tool: $tool" >&2
      exit 1
      ;;
  esac
done

echo "$bin" >>"$GITHUB_PATH"
