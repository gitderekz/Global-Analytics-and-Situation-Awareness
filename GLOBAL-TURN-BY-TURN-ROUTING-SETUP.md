# Global Turn-by-Turn Offline Routing Setup Guide

This guide describes how to install, build, run, and reconnect the local offline routing engines used by this project:

- **Valhalla** on port `8002`
- **OSRM** profiles on ports `5001`, `5002`, and `5003`
- **MapTiler Server** on port `3650`
- **Global Analytics backend** on port `5000`
- **Global Analytics frontend** on port `5173`

The project directory is assumed to be:

```text
/home/kali/miradi/Global-Analytics&Situation-Awareness
```

Replace that path if the project is cloned elsewhere.

## 1. Official links

### Routing engines

- Valhalla repository: https://github.com/valhalla/valhalla
- Valhalla build documentation: https://valhalla.github.io/valhalla/start/building/
- Valhalla routing API: https://valhalla.github.io/valhalla/api/route/api-reference/
- Valhalla Python bindings: https://github.com/valhalla/valhalla/tree/master/src/bindings/python
- OSRM backend repository: https://github.com/Project-OSRM/osrm-backend
- OSRM frontend repository: https://github.com/Project-OSRM/osrm-frontend
- OSRM API documentation: https://project-osrm.org/docs/v26.6.1/
- OSRM HTTP documentation: https://project-osrm.org/docs/v26.6.1/http/

### OpenStreetMap data

- OpenStreetMap Planet PBF index: https://planet.openstreetmap.org/pbf/
- Example requested planet file: https://planet.openstreetmap.org/pbf/planet-261207.osm.pbf
- Planet checksums: https://planet.openstreetmap.org/pbf/
- Geofabrik download server: https://download.geofabrik.de/
- Geofabrik Africa extract: https://download.geofabrik.de/africa/
- Geofabrik Asia extract: https://download.geofabrik.de/asia/
- Geofabrik Europe extract: https://download.geofabrik.de/europe/
- Geofabrik North America extract: https://download.geofabrik.de/north-america/
- Geofabrik South America extract: https://download.geofabrik.de/south-america/
- Geofabrik Australia/Oceania extract: https://download.geofabrik.de/australia-oceania/
- Geofabrik Antarctica extract: https://download.geofabrik.de/antarctica/

If a named planet file or dated Geofabrik file has expired, download the current `planet-latest.osm.pbf` or `*-latest.osm.pbf` instead.

### Map display

- MapTiler Server documentation: https://docs.maptiler.com/server/
- MapLibre GL JS: https://maplibre.org/maplibre-gl-js/docs/
- OpenMapTiles: https://openmaptiles.org/

## 2. What this project requires

A normal complete setup has five services:

```text
Frontend            http://localhost:5173
Backend             http://localhost:5000
MapTiler Server     http://localhost:3650
Valhalla            http://localhost:8002
OSRM                http://localhost:5001 / 5002 / 5003
```

Recommended OSRM port allocation:

| Profile | Local port |
|---|---:|
| Driving | 5001 |
| Walking/foot | 5002 |
| Bicycle | 5003 |
| Motorcycle fallback | 5001, using the OSRM car graph |

Valhalla remains single-service on port `8002` and switches costing modes through its API.

## 3. What is supported by each engine

| Mode | Valhalla | OSRM | Offline status |
|---|---|---|---|
| Driving | Supported through `auto` | Supported through a car profile graph | Fully offline after graph build |
| Walking | Supported through `pedestrian` | Supported through a separate foot graph | Fully offline after graph build |
| Bicycle | Supported through `bicycle` | Supported through a separate bicycle graph | Fully offline after graph build |
| Motorcycle/Boda-boda | `motor_scooter` where supported | Use the OSRM car graph or a custom motorcycle profile | Depends on profile quality |
| Ferry | OSM ferry edges may work in Valhalla/OSRM if present | OSM ferry/route data can be included in a graph | Region and OSM tagging dependent |
| MGR/SGR train | Requires rail/transit graph preparation or stored rail waypoints | Standard OSRM road profiles do not provide reliable train routing | Configure explicitly or use waypoint fallback |
| Aircraft | Great-circle interpolation or airport waypoint geometry | Not supported by standard OSRM road graphs | Custom offline geometry |
| Ship | Maritime waypoints or custom sea graph | Not supported by standard OSRM road graphs | Custom offline geometry |

Do not route aircraft or open-ocean ships as roads unless a separate maritime/aviation graph is intentionally installed.

## 4. System prerequisites

Run Ubuntu/Debian commands as a normal user. Only use `sudo` for packages and system installation.

```bash
sudo apt update
sudo apt install -y \
  build-essential git cmake ninja-build pkg-config \
  autoconf automake libtool curl wget zip unzip tar \
  python3 python3-venv python3-pip
```

Verify the tools:

```bash
g++ --version
cmake --version
ninja --version
git --version
python3 --version
node --version
npm --version
curl --version
```

Create the routing workspace:

```bash
mkdir -p /home/kali/miradi/Global-Analytics\&Situation-Awareness
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness
mkdir -p Valhalla/data Valhalla/scripts OSRM/data OSRM/scripts
```

The shell should be quoted because the project path contains `&`.

## 5. Download the routing source repositories

### Valhalla

Official repository:

```text
https://github.com/valhalla/valhalla
```

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/Valhalla

git clone --depth 1 https://github.com/valhalla/valhalla.git valhalla
```

### OSRM backend

Official repository:

```text
https://github.com/Project-OSRM/osrm-backend
```

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM

git clone --depth 1 https://github.com/Project-OSRM/osrm-backend.git osrm-backend
```

Official OSRM frontend:

```text
https://github.com/Project-OSRM/osrm-frontend
```

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM

git clone --depth 1 https://github.com/Project-OSRM/osrm-frontend.git osrm-frontend
```

The routing source clones may be detached from upstream Git if that is desired. They do not need nested `.git` directories for an outer application repository.

To verify source clone roots:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness

ls -la Valhalla/valhalla | head
ls -la OSRM/osrm-backend | head
ls -la OSRM/osrm-frontend | head
```

## 6. Obtain the .osm.pbf file

For the exact date named by this project:

```text
https://planet.openstreetmap.org/pbf/planet-261207.osm.pbf
```

For a Tanzania-only region:

```text
https://download.geofabrik.de/africa/tanzania-latest.osm.pbf
```

Download Tanzania using wget:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM/data
wget -c https://download.geofabrik.de/africa/tanzania-latest.osm.pbf
```

Download Tanzania for Valhalla too:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/Valhalla/data
wget -c https://download.geofabrik.de/africa/tanzania-latest.osm.pbf
```

A planet or continent PBF can instead be downloaded with the matching Geofabrik URL:

```bash
# Africa
https://download.geofabrik.de/africa/africa-latest.osm.pbf

# Asia
https://download.geofabrik.de/asia/asia-latest.osm.pbf

# Europe
https://download.geofabrik.de/europe/europe-latest.osm.pbf

# North America
https://download.geofabrik.de/north-america/north-america-latest.osm.pbf

# South America
https://download.geofabrik.de/south-america/south-america-latest.osm.pbf

# Australia and Oceania
https://download.geofabrik.de/australia-oceania/australia-oceania-latest.osm.pbf

# Antarctica
https://download.geofabrik.de/antarctica/antarctica-latest.osm.pbf
```

Verify a download:

```bash
ls -lh *.osm.pbf
sha256sum *.osm.pbf
```

Planet and continent graphs require much more memory and storage than Tanzania. Do not start them until checking disk capacity:

```bash
df -h /
free -h
nproc
```

A planet extraction can require hundreds of gigabytes of temporary and final storage. A continent graph can still require tens or hundreds of gigabytes.

## 7. Install Valhalla

The project helper can create an isolated Python environment and install official `pyvalhalla` bindings:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/Valhalla
./setup-native.sh
```

Activate it manually when needed:

```bash
source .venv/bin/activate
python -m pip show pyvalhalla
```

Create or regenerate the Valhalla configuration:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/Valhalla

.venv/bin/valhalla_build_config \
  --mjolnir-tile-dir "$(pwd)/data/tiles" \
  --mjolnir-tile-extract "$(pwd)/data/tiles.tar" \
  --httpd-service valhalla_service \
  --httpd-listen 0.0.0.0 \
  --httpd-port 8002 \
  --mjolnir-concurrency 4 \
  > data/valhalla.json
```

Build the Valhalla graph:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/Valhalla
./scripts/build-tiles.sh data/tanzania-latest.osm.pbf
```

For another PBF:

```bash
./scripts/build-tiles.sh /absolute/path/to/planet-261207.osm.pbf
```

Graph output is placed in:

```text
Valhalla/data/tiles/
Valhalla/data/tiles.tar
Valhalla/data/valhalla.json
```

Start Valhalla:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/Valhalla
./scripts/start.sh
```

Test Valhalla:

```bash
curl -fsS -X POST http://localhost:8002/status \
  -H 'Content-Type: application/json' \
  -d '{}'

curl -fsS -X POST http://localhost:8002/route \
  -H 'Content-Type: application/json' \
  -d '{
    "locations": [
      {"lat": -6.7924, "lon": 39.2083},
      {"lat": -6.8161, "lon": 39.2695}
    ],
    "costing": "auto",
    "units": "kilometers"
  }'
```

Valhalla costing options:

| Mode | Costing value |
|---|---|
| Driving | `auto` |
| Walking | `pedestrian` |
| Bicycle | `bicycle` |
| Motorcycle/Boda-boda | `motor_scooter` when available |
| Bus | `bus` |
| Truck | `truck` |
| Ferry/Multimodal | `multimodal`, but only where OSM ferry/transit data exists |
| Train | `multimodal` or custom railway/transit setup, not a guaranteed standalone train graph |

Motorcycle costing support can vary by Valhalla release. Test `/route` after graph build and fall back to `auto` only if `motor_scooter` is unavailable in the installed release.

## 8. Build and run OSRM

### Install native dependencies

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
./setup-native.sh
```

This installs native build dependencies and clones/bootstraps vcpkg.

If vcpkg is already present:

```bash
export VCPKG_ROOT=$HOME/vcpkg
```

### Build OSRM binaries

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
./scripts/build-source.sh
```

Built binaries are copied to:

```text
OSRM/bin/osrm-extract
OSRM/bin/osrm-partition
OSRM/bin/osrm-customize
OSRM/bin/osrm-routed
```

Official OSRM source:

```text
OSRM/osrm-backend
```

Official OSRM profiles:

```text
OSRM/osrm-backend/profiles/car.lua
OSRM/osrm-backend/profiles/foot.lua
OSRM/osrm-backend/profiles/bicycle.lua
```

### Build the driving graph

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
./scripts/build-graph.sh \
  data/tanzania-latest.osm.pbf \
  osrm-backend/profiles/car.lua \
  driving
```

Output:

```text
OSRM/data/driving/region.osrm.*
```

### Build the walking graph

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
./scripts/build-graph.sh \
  data/tanzania-latest.osm.pbf \
  osrm-backend/profiles/foot.lua \
  foot
```

Output:

```text
OSRM/data/foot/region.osrm.*
```

### Build the bicycle graph

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
./scripts/build-graph.sh \
  data/tanzania-latest.osm.pbf \
  osrm-backend/profiles/bicycle.lua \
  bicycle
```

Output:

```text
OSRM/data/bicycle/region.osrm.*
```

Do not delete a profile graph when OSRM reports missing components. Rebuild the complete profile instead.

### Build every OSRM profile from another PBF

```bash
PBF=/absolute/path/to/planet-261207.osm.pbf

cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM

./scripts/build-graph.sh "$PBF" osrm-backend/profiles/car.lua driving
./scripts/build-graph.sh "$PBF" osrm-backend/profiles/foot.lua foot
./scripts/build-graph.sh "$PBF" osrm-backend/profiles/bicycle.lua bicycle
```

Motorcycle:

- Best: use the Valhalla `motor_scooter` costing mode.
- OSRM fallback: start the car profile and select motorcycle in the application, so OSRM routes using the car graph.
- Do not claim true motorcycle-road behavior unless a custom OSRM Lua profile has been created and tested.

## 9. Start the routing engines

### Valhalla

Terminal 1:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/Valhalla
./scripts/start.sh
```

Listen port:

```text
8002
```

### OSRM driving

Terminal 2:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
OSRM_PROFILE=driving OSRM_PORT=5001 ./scripts/start.sh "$(pwd)/data/driving/region.osrm"
```

### OSRM walking

Terminal 3:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
OSRM_PROFILE=foot OSRM_PORT=5002 ./scripts/start.sh "$(pwd)/data/foot/region.osrm"
```

### OSRM bicycle

Terminal 4:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
OSRM_PROFILE=bicycle OSRM_PORT=5003 ./scripts/start.sh "$(pwd)/data/bicycle/region.osrm"
```

Do not start bicycle on port `5003` unless the `OSRM/data/bicycle/region.osrm.*` components exist.

## 10. Test routing services

### Valhalla status and route

```bash
curl -fsS http://localhost:8002/status

curl -fsS -X POST http://localhost:8002/route \
  -H 'Content-Type: application/json' \
  -d '{
    "locations": [
      {"lat": -6.7924, "lon": 39.2083},
      {"lat": -6.8161, "lon": 39.2695}
    ],
    "costing": "auto",
    "units": "kilometers"
  }'
```

### OSRM driving

```bash
curl -fsS 'http://localhost:5001/route/v1/driving/39.2083,-6.7924;39.2695,-6.8161?overview=full&geometries=geojson&steps=true'
```

### OSRM walking

```bash
curl -fsS 'http://localhost:5002/route/v1/driving/39.2083,-6.7924;39.2695,-6.8161?overview=full&geometries=geojson&steps=true'
```

### OSRM bicycle

```bash
curl -fsS 'http://localhost:5003/route/v1/driving/39.2083,-6.7924;39.2695,-6.8161?overview=full&geometries=geojson&steps=true'
```

A running service should return HTTP `200` and `routes`, `geometry`, `distance`, or `duration` fields.

## 11. Start MapTiler Server

The routing engines and MapTiler Server share the same geographic extract area but use different file formats:

- Map display: `.mbtiles`
- Routing: `.osm.pbf`

From the project root:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness
sudo ./maptiler-server/maptiler-server --config maptiler-server/config.json
```

The exact executable or command may differ by installed MapTiler release. Keep MapTiler on:

```text
http://localhost:3650
```

Inspect the MapTiler process:

```bash
ss -ltnp | grep 3650
curl -fsS http://localhost:3650/ -I
```

## 12. Configure the backend

From the project root:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/backend
cp -n .env.example .env
```

Set these values in `backend/.env`:

```dotenv
ROUTING_ENGINE=valhalla
VALHALLA_URL=http://localhost:8002
OSRM_URL=http://localhost:5001
OSRM_FOOT_URL=http://localhost:5002
OSRM_BICYCLE_URL=http://localhost:5003
MAP_SERVER_URL=http://localhost:3650
CORS_ORIGIN=http://localhost:5173
```

If the backend runs in Docker and Valhalla/OSRM run directly on the Ubuntu host:

```dotenv
ROUTING_ENGINE=valhalla
VALHALLA_URL=http://host.docker.internal:8002
OSRM_URL=http://host.docker.internal:5001
OSRM_FOOT_URL=http://host.docker.internal:5002
OSRM_BICYCLE_URL=http://host.docker.internal:5003
```

Docker on Linux may require `host-gateway` configuration if `host.docker.internal` is unavailable.

Install and start the backend:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/backend
npm install
npm run dev
```

Backend health:

```bash
curl -fsS http://localhost:5000/api/v1/health
```

Main route resolution endpoint:

```text
POST /api/v1/analytics/routes/resolve
```

Example:

```bash
curl -fsS -X POST http://localhost:5000/api/v1/analytics/routes/resolve \
  -H 'Content-Type: application/json' \
  -d '{
    "mode": "driving",
    "points": [
      {"latitude": -6.7924, "longitude": 39.2083},
      {"latitude": -6.8161, "longitude": 39.2695}
    ]
  }'
```

## 13. Configure provider selection in the frontend

Open:

```text
Settings → Routes Provider
```

Choose:

- Valhalla
- OSRM

The selection is persisted in the backend `Settings` table using `routingProvider` and is also stored in browser local storage.

Backend provider endpoints:

```text
GET  /api/v1/analytics/routing-provider
PUT  /api/v1/analytics/routing-provider
POST /api/v1/analytics/routes/resolve
```

Provider status can be tested by browser login and API request, or from Settings using **Refresh Routing Status**.

## 14. Start the frontend

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/frontend
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

The dashboard Routes control calls:

```text
GET /api/v1/analytics/routes
```

The route is resolved into MapLibre GeoJSON and drawn on top of the MapTiler/MBTiles base map.

## 15. Quick all-services startup

Use four terminals.

Terminal 1: MapTiler

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness
./maptiler-server/maptiler-server
```

Terminal 2: backend

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/backend
npm run dev
```

Terminal 3: frontend

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/frontend
npm run dev
```

Terminal 4: Valhalla

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/Valhalla
./scripts/start.sh
```

OSRM can be started in separate terminals:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
OSRM_PROFILE=driving OSRM_PORT=5001 ./scripts/start.sh "$(pwd)/data/driving/region.osrm"
```

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
OSRM_PROFILE=foot OSRM_PORT=5002 ./scripts/start.sh "$(pwd)/data/foot/region.osrm"
```

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
OSRM_PROFILE=bicycle OSRM_PORT=5003 ./scripts/start.sh "$(pwd)/data/bicycle/region.osrm"
```

The bicycle command in this guide is for a graph if it has already been built. The current script validation uses `.properties` and the graph component base name.

## 16. OSRM bicycle graph recovery

A bicycle graph is broken if `osrm-routed` reports required components missing.

Rebuild the bicycle graph from the PBF:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM
rm -rf data/bicycle
./scripts/build-graph.sh \
  data/tanzania-latest.osm.pbf \
  osrm-backend/profiles/bicycle.lua \
  bicycle
```

Start it:

```bash
OSRM_PROFILE=bicycle OSRM_PORT=5003 ./scripts/start.sh "$(pwd)/data/bicycle/region.osrm"
```

Test:

```bash
curl -fsS 'http://localhost:5003/route/v1/driving/39.2083,-6.7924;39.2695,-6.8161?overview=full&geometries=geojson&steps=true'
```

If the bicycle graph remains incomplete, delete only that graph folder and repeat extraction/partition/customize. Do not mix files from another PBF or profile.

## 17. Ferry and train routing

### Ferry

Standard OSRM and Valhalla routing behavior depends on OSM ferry tags and a route graph containing ferry ways.

Use:

- map mode `ship` for stored port/waypoint routes
- `multimodal` in Valhalla for an OSM ferry connection
- custom maritime waypoint geometry for open-ocean ship paths

### Train

Standard OSRM car, foot, and bicycle profiles do not provide a railway route graph.

Options:

1. Store exact MGR/SGR railway waypoints and display them as LineString routes.
2. Prepare a Valhalla transit/rail graph with a transit dataset.
3. Use a custom train routing profile or graph for Dar-es-Salaam–Morogoro–Dodoma and other lines.

Do not present a straight train line as turn-by-turn train routing.

## 18. Switching providers

Use the Settings UI:

```text
Settings → Routes Provider
```

Or switch with the project helper:

```bash
cd /home/kali/miradi/Global-Analytics\&Situation-Awareness
./ROUTING_CONTROL.sh valhalla
./ROUTING_CONTROL.sh osrm
./ROUTING_CONTROL.sh status
```

Changing the provider through Settings updates the database runtime setting. Restarting the backend is not required.

## 19. Disk cleanup

Never delete a running graph folder or source repository.

### Remove OSRM temporary extraction folders

```bash
find /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM/data \
  -mindepth 2 -type d -name 'osrm-extract-*' -exec rm -rf {} +
```

### Remove duplicate copied PBF files inside OSRM profile folders

```bash
find /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM/data \
  -mindepth 2 -type f -name 'region.osm.pbf' -delete
```

### Remove OSRM temporary build output

```bash
rm -rf /tmp/osrm-backend
rm -rf /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM/osrm-backend/build
```

### Remove Python and CMake caches only if not needed

```bash
rm -rf /home/kali/.cache/pip
rm -rf /home/kali/.cache/cmake
rm -rf /home/kali/.cache/pypoetry
```

Do not remove `/home/kali/vcpkg` unless OSRM source rebuilding is no longer required. vcpkg can be several gigabytes and is expensive to rebuild.

### Remove backend exports

```bash
rm -rf /home/kali/miradi/Global-Analytics\&Situation-Awareness/backend/uploads/exports/*
```

### Remove unused OSRM graph

Only after stopping OSRM:

```bash
rm -rf /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM/data/bicycle
```

### Show disk usage

```bash
df -h /
du -sh \
  /home/kali/miradi/Global-Analytics\&Situation-Awareness/Valhalla/data \
  /home/kali/miradi/Global-Analytics\&Situation-Awareness/OSRM/data \
  /home/kali/vcpkg \
  /home/kali/.cache
```

## 20. Port and process troubleshooting

Check listeners:

```bash
sudo ss -ltnp | grep -E ':(5000|5001|5002|5003|8002|3650|5173)'
```

Stop a process by port:

```bash
sudo kill -9 "$(sudo lsof -t -i:5000)"
sudo kill -9 "$(sudo lsof -t -i:5001)"
sudo kill -9 "$(sudo lsof -t -i:8002)"
```

Avoid killing OSRM accidentally:

```bash
ps -eo pid,cmd | grep -E 'osrm-routed|valhalla_service|maptiler-server|server.js|vite'
```

## 21. Verify full route flow

Test ports:

```bash
curl -I http://localhost:3650/
curl -I http://localhost:8002/status
curl -I http://localhost:5001/route/v1/driving/0,0;0.01,0.01
curl -I http://localhost:5000/api/v1/health
curl -I http://localhost:5173/
```

Test backend routing:

```bash
curl -fsS -X POST http://localhost:5000/api/v1/analytics/routes/resolve \
  -H 'Content-Type: application/json' \
  -d '{
    "mode": "driving",
    "points": [
      {"latitude": -6.7924, "longitude": 39.2083},
      {"latitude": -6.8161, "longitude": 39.2695}
    ]
  }'
```

## 22. Git ignore rules

Routing source directories should be committed normally after nested `.git` metadata is removed. Keep generated data ignored:

```text
Valhalla/.venv/
Valhalla/data/tiles/
Valhalla/data/*.osm.pbf
Valhalla/data/valhalla.json

OSRM/bin/
OSRM/data/**/*.osm.pbf
OSRM/data/**/region.osrm*
OSRM/osrm-backend/build/
```

A source clone must not still contain its own `.git` directory if it should be stored as ordinary files in the outer application repository:

```bash
rm -rf OSRM/osrm-backend/.git
rm -rf OSRM/osrm-frontend/.git
rm -rf Valhalla/valhalla/.git
```

## 23. Final operating checklist

- MapTiler base map is running on `3650`.
- Backend is running on `5000`.
- Frontend is running on `5173`.
- Valhalla is running on `8002`.
- OSRM driving, walking, and bicycle engines are running on their selected ports.
- `ROUTING_ENGINE` or the database provider setting selects Valhalla or OSRM.
- Driving routes use road graph geometry, not straight lines.
- Walking and bicycle use separate OSRM graphs or Valhalla costings.
- Aircraft routes use offline great-circle geometry.
- Ship/train routes use explicit maritime/railway waypoints or an installed custom graph.
- Origin and destination markers remain visible until Clear Route is used.
- The 30-second dashboard refresh updates points and preserves custom routes.
