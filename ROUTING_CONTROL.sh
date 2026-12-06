#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
ENGINE="${1:-status}"

case "$ENGINE" in
  valhalla)
    sed -i 's/^ROUTING_ENGINE=.*/ROUTING_ENGINE=valhalla/' "$ROOT/backend/.env" 2>/dev/null || true
    grep -q '^ROUTING_ENGINE=' "$ROOT/backend/.env" 2>/dev/null || printf 'ROUTING_ENGINE=valhalla\nVALHALLA_URL=http://localhost:8002\nOSRM_URL=http://localhost:5001\n' >> "$ROOT/backend/.env"
    echo "Main backend configured for Valhalla on port 8002"
    ;;
  osrm)
    sed -i 's/^ROUTING_ENGINE=.*/ROUTING_ENGINE=osrm/' "$ROOT/backend/.env" 2>/dev/null || true
    grep -q '^ROUTING_ENGINE=' "$ROOT/backend/.env" 2>/dev/null || printf 'ROUTING_ENGINE=osrm\nVALHALLA_URL=http://localhost:8002\nOSRM_URL=http://localhost:5001\n' >> "$ROOT/backend/.env"
    echo "Main backend configured for OSRM on port 5001"
    ;;
  status)
    for item in \
      "Valhalla|http://localhost:8002/status" \
      "OSRM|http://localhost:5001/route/v1/driving/0,0;0.01,0.01?overview=false" \
      "MapTiler|http://localhost:3650" \
      "Backend|http://localhost:5000/api/v1/health"; do
      name="${item%%|*}"; url="${item#*|}";
      if curl -fsS --max-time 2 "$url" >/dev/null 2>&1; then echo "[$name] running"; else echo "[$name] stopped/unreachable"; fi
    done
    ;;
  *)
    echo "Usage: $0 {valhalla|osrm|status}"; exit 1
    ;;
esac
