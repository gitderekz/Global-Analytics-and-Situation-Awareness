#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

python3 -m venv .venv
. .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install pyvalhalla

mkdir -p data/tiles
cat > data/valhalla.json <<EOF
{
  "mjolnir": {
    "tile_dir": "${ROOT}/data/tiles",
    "tile_extract": "${ROOT}/data/tiles.tar"
  },
  "service_limits": {
    "auto": { "max_distance": 5000000.0, "max_locations": 20 },
    "pedestrian": { "max_distance": 5000000.0, "max_locations": 20 },
    "bicycle": { "max_distance": 5000000.0, "max_locations": 20 },
    "motor_scooter": { "max_distance": 5000000.0, "max_locations": 20 },
    "bus": { "max_distance": 5000000.0, "max_locations": 20 },
    "truck": { "max_distance": 5000000.0, "max_locations": 20 }
  },
  "httpd": {
    "service": "valhalla_service",
    "listen": "0.0.0.0",
    "port": 8002,
    "threads": 4
  }
}
EOF

printf '\nValhalla native environment installed in %s/.venv\n' "$ROOT"
printf 'Next: place Tanzania .osm.pbf in %s/data and run ./scripts/build-tiles.sh\n' "$ROOT"
