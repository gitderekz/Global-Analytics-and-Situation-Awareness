#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

sudo apt update
sudo apt install -y build-essential git cmake ninja-build pkg-config autoconf automake libtool curl zip unzip tar

if [[ ! -d "$HOME/vcpkg" ]]; then
  git clone --depth 1 https://github.com/microsoft/vcpkg.git "$HOME/vcpkg"
else
  git -C "$HOME/vcpkg" pull --ff-only || true
fi
"$HOME/vcpkg/bootstrap-vcpkg.sh"

mkdir -p data
printf 'Native OSRM source dependencies are ready. Run ./scripts/build-source.sh after setting VCPKG_ROOT.\n'
