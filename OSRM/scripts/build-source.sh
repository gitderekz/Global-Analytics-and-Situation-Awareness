#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SOURCE="$ROOT/osrm-backend"
BUILD_SOURCE="/tmp/osrm-source"
export VCPKG_ROOT="${VCPKG_ROOT:-$HOME/vcpkg}"
export PATH="$HOME/.local/bin:$PATH"
[[ -d "$VCPKG_ROOT" ]] || { echo "Missing vcpkg at $VCPKG_ROOT"; exit 1; }

rm -rf "$BUILD_SOURCE"
git -C "$SOURCE" worktree prune
git -C "$SOURCE" worktree add --detach "$BUILD_SOURCE" HEAD
cd "$BUILD_SOURCE"

cmake --preset ci-linux
cmake --build --preset ci-linux
sudo cmake --install build
