# Independent OSRM Routing Project

Official repositories:
- Backend: https://github.com/Project-OSRM/osrm-backend
- Frontend: https://github.com/Project-OSRM/osrm-frontend
- API docs: https://project-osrm.org/docs/v26.6.1/index.html

This project runs the OSRM backend and optional frontend independently from MapTiler and Valhalla.

## Ports

- OSRM backend: `5001`
- Optional OSRM frontend: `9966`
- Main application backend: `5000`
- MapTiler Server: `3650`
- Valhalla: `8002`

## Native setup

```bash
./setup-native.sh
./scripts/build-source.sh
./scripts/build-graph.sh /absolute/path/tanzania-latest.osm.pbf
./scripts/start.sh
```

The graph script uses the official MLD pipeline: `osrm-extract`, `osrm-partition`, and `osrm-customize`.

Test:

```bash
curl 'http://127.0.0.1:5001/route/v1/driving/39.2083,-6.7924;39.2695,-6.8161?overview=full&geometries=geojson&steps=true'
```

## Optional frontend

```bash
cd osrm-frontend
npm install
npm run start
```

Configure it to query `http://localhost:5001`; the frontend repository can run independently on `9966`.
