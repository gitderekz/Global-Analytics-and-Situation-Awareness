#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
[[ -f .venv/bin/python ]] || { echo "Run ./setup-native.sh first"; exit 1; }
[[ -f data/valhalla.json ]] || { echo "Missing data/valhalla.json"; exit 1; }
. .venv/bin/activate
if [[ -x .venv/bin/valhalla_service ]]; then
  exec .venv/bin/valhalla_service data/valhalla.json 1
fi
exec python -m valhalla valhalla_service data/valhalla.json 1
