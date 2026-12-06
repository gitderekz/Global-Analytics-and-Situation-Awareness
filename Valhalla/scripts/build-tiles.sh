#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
. .venv/bin/activate

OSM_PBF="${1:-$ROOT/data/tanzania-latest.osm.pbf}"
[[ -f "$OSM_PBF" ]] || { echo "Missing OSM extract: $OSM_PBF"; exit 1; }

python -m valhalla valhalla_build_tiles -c data/valhalla.json "$OSM_PBF"
python -m valhalla valhalla_build_extract -c data/valhalla.json

echo "Valhalla routing graph built in $ROOT/data"
