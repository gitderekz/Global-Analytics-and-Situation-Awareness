# Independent Valhalla Routing Project

Official source: https://github.com/valhalla/valhalla

This project contains a native/local Valhalla environment separate from MapTiler and OSRM.

## Local setup

The least-risk option on Ubuntu is source build or official Python bindings for graph tooling. Inspect the official build guide: https://valhalla.github.io/valhalla/start/building/

A helper is provided:

```bash
./setup-native.sh
./scripts/build-tiles.sh /absolute/path/tanzania-latest.osm.pbf
./scripts/start.sh
```

Valhalla should listen on `127.0.0.1:8002`.

## Offline data

Place the raw `.osm.pbf` extract in `data/`. Routing graph output is written to `data/tiles/`. MapTiler `.mbtiles` files are only for display and cannot replace this graph.

## Switching from the main application

Set `ROUTING_ENGINE=valhalla` and `VALHALLA_URL=http://localhost:8002` in `backend/.env`.
