#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

PORT="${OSRM_PORT:-5001}"
PROFILE_NAME="${OSRM_PROFILE:-driving}"
GRAPH="${1:-$ROOT/data/$PROFILE_NAME/region.osrm}"
[[ -x "$ROOT/bin/osrm-routed" ]] || { echo "Build/install OSRM first: ./scripts/build-source.sh"; exit 1; }
[[ -f "${GRAPH}.properties" ]] || { echo "Missing OSRM graph components: ${GRAPH}.properties"; exit 1; }

exec "$ROOT/bin/osrm-routed" --algorithm mld --port "$PORT" "$GRAPH"
