#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

OSM_PBF="${1:-$ROOT/data/tanzania-latest.osm.pbf}"
PROFILE="${2:-$ROOT/osrm-backend/profiles/car.lua}"
PROFILE_NAME="${3:-driving}"
[[ -f "$OSM_PBF" ]] || { echo "Missing OSM extract: $OSM_PBF"; exit 1; }
[[ -f "$PROFILE" ]] || { echo "Missing OSRM profile: $PROFILE"; exit 1; }

GRAPH="$ROOT/data/$PROFILE_NAME"
mkdir -p "$GRAPH"
if [[ ! -f "$GRAPH/region.osm.pbf" ]]; then cp "$OSM_PBF" "$GRAPH/region.osm.pbf"; fi

"$ROOT/bin/osrm-extract" -p "$PROFILE" "$GRAPH/region.osm.pbf"
"$ROOT/bin/osrm-partition" "$GRAPH/region.osrm"
"$ROOT/bin/osrm-customize" "$GRAPH/region.osrm"

echo "OSRM $PROFILE_NAME graph built in $GRAPH"
