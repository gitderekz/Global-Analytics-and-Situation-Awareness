==============
where can i get the formula for routes drawing between two or more points on my locally hosted maptiler-server.
==============

MapTiler Server only serves map tiles and styles—it does not have a built-in routing engine to calculate road paths. To draw routes offline, you need a separate local routing engine to calculate the coordinates, and then draw the resulting line on your map using a GeoJSON LineString layer.

Step 1: Run an offline routing engine (to get the road path)

If you want the line to follow actual roads (rather than a straight line "as the crow flies"), run one of these open-source routing engines locally alongside MapTiler Server using the same .osm.pbf map data:
• OSRM (Open Source Routing Machine): Very fast, lightweight, and easy to run via Docker. It exposes a local HTTP API (http://localhost:5000/route/v1/driving/lon1,lat1;lon2,lat2?geometries=geojson) that directly returns a GeoJSON route.
• Valhalla: Great if you need multimodal routing (walking, cycling, driving) or offline elevation/turn-by-turn directions.
• GraphHopper: Java-based routing engine that runs easily offline and outputs GeoJSON routes.
(Note: If you only need a straight line between two coordinates, you don't need a routing engine—just pass [ [lon1, lat1], [lon2, lat2] ] directly into Step 2).

Step 2: Draw the route on your map (MapLibre / Mapbox GL JS)

Once you fetch the route coordinates (in [longitude, latitude] order) from your routing engine, add them as a GeoJSON source and a line layer in your frontend JavaScript:
javascript
// 1. Add the GeoJSON route data
map.addSource('route', {
  type: 'geojson',
  data: {
    type: 'Feature',
    geometry: {
      type: 'LineString',
      coordinates: [
        [39.2695, -6.7760], // Point A [lon, lat]
        [39.2803, -6.8161]  // Point B [lon, lat] (replace with routing API geometry)
      ]
    }
  }
});

// 2. Style and draw the route line
map.addLayer({
  id: 'route-line',
  type: 'line',
  source: 'route',
  layout: {
    'line-join': 'round',
    'line-cap': 'round'
  },
  paint: {
    'line-color': '#3b82f6',
    'line-width': 5
  }
});
Tumia msimbo kwa uangalifu.

Summary of the offline architecture

1. MapTiler Server: Serves your offline vector tiles and style.json to the browser.
2. OSRM / Valhalla / GraphHopper: Runs locally to compute the road geometry between points.
3. MapLibre GL JS (or Mapbox GL JS): Renders the base map from MapTiler Server and overlays the GeoJSON LineString on top.
Do you need turn-by-turn road routing (requiring an engine like OSRM or Valhalla) or just straight lines between coordinates, and do you already have the raw .osm.pbf file for your area?

=================
where can i get the formula/technology for routes drawing between two or more points on my locally hosted maptiler-server.
I want the turn-by-turn road routing and not just boring straight line
================
To get turn-by-turn road routing offline, you need to run a dedicated local routing engine alongside MapTiler Server using raw OpenStreetMap (.osm.pbf) data.
Under the hood, these engines use graph shortest-path algorithms (like Contraction Hierarchies, Dijkstra's, or A*) to snap your coordinates to the nearest road segments, follow one-way streets and speed limits, and output a GeoJSON route line plus turn-by-turn text instructions.

1. Best Offline Turn-by-Turn Routing Engines

Choose one of these three open-source engines to host locally on your server:

Engine	Best For	Setup & Speed
OSRM (Open Source Routing Machine)	Fast car/bike/foot routing with simple setup	C++ based; fastest query speed; runs easily via Docker.
Valhalla	Multimodal routing, turn-by-turn voice/text instructions, and dynamic costing	C++ based; uses tiled routing graphs (low RAM usage); great turn-by-turn step data.
GraphHopper	Custom vehicle rules, Java environments, and matrix routing	Java based; single .jar file setup; very customizable road profiles.


2. Step-by-Step Setup (Using OSRM as an Example)


Step A: Download raw .osm.pbf road data

MapTiler Server uses .mbtiles (for visual rendering), which cannot be used for routing. Download the raw OpenStreetMap extract for your region (e.g., Tanzania) from Geofabrik (tanzania-latest.osm.pbf).

Step B: Build the road network graph & start the local routing server

Using Docker, pre-process the .osm.pbf file into a routing graph and launch the API on port 5000:
bash
# 1. Extract road network (using car profile)
docker run -t -v "${PWD}:/data" ghcr.io/project-osrm/osrm-backend osrm-extract -p /opt/car.lua /data/tanzania-latest.osm.pbf

# 2. Partition and customize the graph
docker run -t -v "${PWD}:/data" ghcr.io/project-osrm/osrm-backend osrm-partition /data/tanzania-latest.osrm
docker run -t -v "${PWD}:/data" ghcr.io/project-osrm/osrm-backend osrm-customize /data/tanzania-latest.osrm

# 3. Start the local HTTP routing server
docker run -t -i -p 5000:5000 -v "${PWD}:/data" ghcr.io/project-osrm/osrm-backend osrm-routed --algorithm mld /data/tanzania-latest.osrm
Tumia msimbo kwa uangalifu.

Step C: Fetch the route & draw it on your map

Query your local OSRM server from your frontend JavaScript (overview=full gives the exact road curves, and steps=true gives turn-by-turn directions):
javascript
// Coordinates in [longitude, latitude] format (e.g., Kinondoni to Posta, Dar es Salaam)
const start = [39.2695, -6.7760];
const end = [39.2896, -6.8161];

const url = `http://localhost:5000/route/v1/driving/${start[0]},${start[1]};${end[0]},${end[1]}?overview=full&geometries=geojson&steps=true`;

fetch(url)
  .then(res => res.json())
  .then(data => {
    const route = data.routes[0];
    
    // 1. GeoJSON geometry following the exact roads
    const routeGeometry = route.geometry; 

    // 2. Turn-by-turn maneuver instructions
    const steps = route.legs[0].steps;
    steps.forEach(step => {
      console.log(step.maneuver.type, step.maneuver.modifier, step.name);
    });

    // 3. Draw on your MapLibre / Mapbox GL map
    map.addSource('route', {
      type: 'geojson',
      data: {
        type: 'Feature',
        geometry: routeGeometry
      }
    });

    map.addLayer({
      id: 'route-line',
      type: 'line',
      source: 'route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#2563eb', 'line-width': 5 }
    });
  });
Tumia msimbo kwa uangalifu.

Summary of What Runs on Your Server

• Port 3650 (MapTiler Server): Serves your offline map tiles and 3D style.
• Port 5000 (OSRM / Valhalla): Receives start/end coordinates and returns the exact road path + turn-by-turn steps.
Are you running your server on Linux or Windows (and do you have Docker installed), and what travel modes (driving, walking, motorcycle/boda-boda) do you need?

===============================
i dont use docker, i use ubuntu pc i want all modes [driving, walking, motorcycle/boda-boda,aeroplane,ship,train(mgr&sgr)]
===============================
To support all of those modes natively on Ubuntu without Docker, use a hybrid setup: Valhalla for land transport (driving, walking, motorcycle/boda-boda, and trains) combined with custom GeoJSON/graph routing for ships and airplanes.
Standard OpenStreetMap (.osm.pbf) files contain roads, footpaths, and railway tracks (including Tanzania's MGR and SGR lines), which Valhalla can route out-of-the-box. However, airplanes and ships do not follow physical road networks in OSM (aside from short ferry lines), so they require a different approach.

1. Land Modes (Driving, Walking, Boda-Boda, Train): Use Valhalla

Unlike OSRM (which requires running separate servers and ports for each mode), Valhalla runs as a single C++ service on Ubuntu that switches between auto, pedestrian, motorcycle, and rail dynamically per API request.

Step A: Install Valhalla natively on Ubuntu

Ubuntu's official repositories include Valhalla, so you can install it directly without Docker or compiling from source:
bash
sudo apt update
sudo apt install -y valhalla-bin
Tumia msimbo kwa uangalifu.

Step B: Build the routing tiles from your .osm.pbf

Download tanzania-latest.osm.pbf (from Geofabrik) and generate Valhalla's routing tile directory:
bash
mkdir -p ~/valhalla_data/tiles

# 1. Generate default configuration
valhalla_build_config --mjolnir-tile-dir ~/valhalla_data/tiles --mjolnir-tile-extract ~/valhalla_data/tiles.tar > ~/valhalla_data/valhalla.json

# 2. Build the routing graph (includes roads, paths, and MGR/SGR railways)
valhalla_build_tiles -c ~/valhalla_data/valhalla.json tanzania-latest.osm.pbf
Tumia msimbo kwa uangalifu.

Step C: Start the local Valhalla server

Run the HTTP routing service on port 8002:
bash
valhalla_service ~/valhalla_data/valhalla.json 1
Tumia msimbo kwa uangalifu.

Step D: Request turn-by-turn routes by mode

Send a GET or POST request to http://localhost:8002/route changing the "costing" parameter:
• Driving: "costing": "auto"
• Walking: "costing": "pedestrian"
• Motorcycle / Boda-boda: "costing": "motorcycle" (you can tune use_tracks and use_trails in the costing options so boda-bodas can use shortcuts/unpaved paths)
• Train (MGR & SGR): "costing": "rail" (routes along railway=rail tracks in OSM, such as the Dar es Salaam–Morogoro–Dodoma SGR or Central Line MGR, provided your start/end points snap near a station or track)
(Note: Valhalla encodes route geometry in Polyline6 format by default—use @mapbox/polyline with precision 6 to decode it into GeoJSON coordinates for MapLibre/Mapbox).

2. Sea & Air Modes (Ship & Aeroplane)

OSM only maps short-distance ferries (like the Magogoni–Kigamboni ferry or Dar es Salaam–Zanzibar fast ferries), which Valhalla's "multimodal" or "auto" costing will automatically use if a ferry route connects two roads. For general ships and airplanes, use these two methods:
• Aeroplane (Great Circle Arcs):
Airplanes fly along curved Great Circle paths between airport coordinates (e.g., JNIA DAR to Abeid Amani Karume ZNZ or Kilimanjaro JRO). Use Turf.js (turf.greatCircle(startPoint, endPoint)) directly in your frontend JavaScript to generate a smooth curved GeoJSON LineString between any two airports.
• Ship / Maritime Routing:
OpenStreetMap does not have open-ocean shipping lanes. To route ships around coastlines and islands without crossing land:
	1. Download a maritime shipping lane GeoJSON dataset (such as Global Shipping Lanes from World Bank / OpenStreetMap coastline data) or draw your own coastal waypoints (e.g., Dar es Salaam Port → Zanzibar → Tanga → Mtwara).
	2. Use a lightweight JavaScript pathfinding library like geojson-path-finder (built on Dijkstra's algorithm) in your app to snap ports to the nearest sea lane and compute the water route.

Architecture Summary on Your Ubuntu PC

1. MapTiler Server (localhost:3650): Serves your offline 3D vector map.
2. Valhalla (localhost:8002): Handles turn-by-turn routing for Car, Walking, Boda-Boda, Ferry, and Train (MGR/SGR).
3. Frontend JS (Turf.js + geojson-path-finder): Computes Aeroplane arcs and Ship lanes, and draws all routes as GeoJSON LineString layers on your map.
Would you like the exact JavaScript code to decode Valhalla's response and draw it on MapTiler's map, or help setting up the custom ship/flight GeoJSON routing?



=======================================
ANOTHER IMPORTANT ALTERNTIVE IS OSRM (Open Source Routing Machine)
===================================
can i get OSRM (Open Source Routing Machine) for free fully featured
====================================
Yes\! **You can get****OSRM (Open Source Routing Machine)****completely free, with its full routing functionality.** You do not need to purchase a licence or pay a subscription.

OSRM is open-source software that you can download, install, modify, and host on your own server.

## What do you get for free?

You get the full OSRM routing engine, including:

| Feature | Free? |
| --- | --- |
| Route calculation between two locations | ✅ |
| Multiple alternative routes | ✅ |
| Turn-by-turn route information | ✅ |
| Distance and travel time | ✅ |
| Driving directions | ✅ |
| Route optimization (Trip service) | ✅ |
| Nearest road snapping | ✅ |
| Map matching (GPS traces) | ✅ |
| Distance matrix (Table service) | ✅ |
| Many routing requests | ✅ Self-hosted |
| Custom road network data | ✅ |
| Commercial applications | ✅ |

## Where to download OSRM

These are the official resources:

1. **Source code:** [OSRM GitHub Repository](<https://github.com/Project-OSRM/osrm-backend?utm_source=chatgpt.com>)
2. **Full API documentation:** [OSRM Documentation](<https://project-osrm.org/docs/?utm_source=chatgpt.com>)
3. **Docker installation:** [OSRM Docker setup instructions](<https://github.com/project-osrm/osrm-backend?utm_source=chatgpt.com>)
4. **Try it online:** OSRM Demo Map

## Important: Free online vs self-hosted

There are two ways to use OSRM:

| Option | Cost | Limitations |
| --- | --- | --- |
| Public OSRM demo server | Free | Usage restrictions; not for production |
| Your own OSRM server | Free software | You pay for hosting/electricity |

**My recommendation:** Install OSRM on your own server using Docker. This gives you control over API requests, routing data, performance and availability.

You can also use OpenStreetMap data for Tanzania, Kenya, Uganda or the entire world.

## One important distinction

OSRM is a routing engine, not a complete Google Maps replacement.

For a complete mapping application, you might combine:

- **OSRM:** Routing and directions.
- **OpenStreetMap:** Free map data.
- **Leaflet:** Interactive maps.
- **Nominatim:** Address search and geocoding.

All these have open-source options, although their data and usage licences and hosting requirements differ.

## Let me ask you one thing

What are you planning to build with OSRM?

1. A Google Maps-like navigation application.
2. A delivery application (like Uber Eats or Bolt Food).
3. A fleet management and vehicle tracking system.
4. A logistics system with route optimization and distance matrices.
5. A general-purpose mapping application.

I can help you set up a **completely self-hosted routing platform using free open-source software, without depending on paid Google Maps or Mapbox APIs.**
====================================
once installed will it be able to run offline completely?
====================================
**Yes\! OSRM can run 100% offline after installation and data preparation.** You do not need an internet connection to calculate routes.

You can install it on a laptop, desktop, local server or dedicated machine and use it without internet access.

## What works offline?

| Functionality | Offline support |
| --- | --- |
| Calculate routes | ✅ |
| Alternative routes | ✅ |
| Turn-by-turn directions | ✅ |
| Calculate distances | ✅ |
| Estimate travel times | ✅ |
| Distance matrices | ✅ |
| GPS map matching | ✅ |
| Nearest road snapping | ✅ |
| Multiple destinations | ✅ |
| Route optimization (Trip API) | ✅ |

## What do you need?

You need three things:

1. **OSRM software:** The routing engine.
2. **OpenStreetMap data:** Download the geographical data for your desired region.
3. **A server or computer:** To run OSRM locally.

For example, you can download Tanzania's OpenStreetMap data and prepare it for OSRM.

Once prepared, OSRM can run without internet.

## Example of a completely offline setup

Imagine installing OSRM on a computer in Dar es Salaam.

Your application sends a request:

http

```http
http://localhost:5000/route/v1/driving/39.2083,-6.7924;39.2695,-6.8161?overview=full
```

OSRM calculates the route locally and returns:

- Route geometry.
- Distance in metres.
- Estimated duration in seconds.
- Navigation instructions.

No internet connection required.

## One important consideration

OSRM provides routing, not the actual visual map interface.

For a fully offline mapping application, combine:

| Component | Software |
| --- | --- |
| Routing engine | OSRM |
| Geographic data | OpenStreetMap |
| Map display | Leaflet |
| Offline map tiles | MBTiles |
| Geocoding | Offline Nominatim |

You can then build an application that works without internet access.

**My recommendation:** If your goal is a completely offline navigation system, download the entire Tanzania map dataset, configure OSRM, and use locally stored map tiles.

You can even expand it to cover all of East Africa.
====================================
can it be integrated with maptilerserver
====================================
Absolutely\! **OSRM and MapTiler Server work very well together.** You can combine them to build a complete, self-hosted mapping and navigation platform that works entirely offline.

The important thing is that they perform different functions.

## 1\. How they work together

| Component | Responsibility |
| --- | --- |
| MapTiler Server | Displays maps, roads, buildings and geographical features |
| OSRM | Calculates routes and driving directions |
| OpenStreetMap | Provides geographical and road network data |
| MapLibre GL JS | Displays interactive maps in your application |
| Nominatim | Searches for addresses and places |

## 2\. Proposed architecture

You can run everything on one local server:

text

```text
          YOUR APPLICATION
          (Web / Android)
                 |
                 |
          MAPLIBRE GL JS
                 |
          +------+------+
          |             |
          v             v
    MAPTILER SERVER    OSRM
          |             |
          v             v
     MAP TILES      ROUTING ENGINE
          |             |
          v             v
     MAP DATA       ROAD NETWORK
          |             |
          +------+------+
                 |
          OPENSTREETMAP
             DATA
```

Everything communicates over your local network.

## 3\. Example API endpoints

**MapTiler Server:**

text

```text
http://localhost:3650
```

Example map style:

text

```text
http://localhost:3650/api/maps/streets/style.json
```

**OSRM:**

text

```text
http://localhost:5000
```

Calculate a route:

text

```text
http://localhost:5000/route/v1/driving/39.2083,-6.7924;39.2695,-6.8161?overview=full&geometries=geojson
```

Your application displays the map using MapTiler and draws the route returned by OSRM.

## 4\. Can the entire system work offline?

Yes.

- No Google Maps API required.
- No Mapbox API required.
- No internet connection required.
- No external routing API required.
- No external map tile API required.

You just need to download and prepare your geographical datasets beforehand.

**One licensing consideration:** MapTiler Server has different licensing tiers. Its free version has restrictions on serving third-party-generated MBTiles and GeoPackages. Check its [technical specifications](<https://docs.maptiler.com/guides/self-hosting/map-server/maptiler-server-technical-specification/>) before choosing your data pipeline.  docs.maptiler.com+1

## 5\. My recommended setup

For a serious offline navigation platform, I would use:

- OSRM — routing.
- MapTiler Server — map hosting.
- MapLibre GL JS — frontend.
- OpenStreetMap — geographical data.
- Nominatim — offline address search.

Documentation:

- [OSRM](<https://project-osrm.org/>)
- [MapTiler Server](<https://docs.maptiler.com/guides/on-prem/server/>)
- [MapLibre](<https://maplibre.org/>)
- [Nominatim](<https://nominatim.org/>)

### One interesting possibility

You could build your own offline equivalent of Google Maps, including:

- Interactive maps.
- Search for streets and locations.
- Driving directions.
- Multiple alternative routes.
- Distance and travel-time calculations.
- GPS navigation.
- Offline maps.
- Route optimization.

**You could even install the entire platform on a local server in Tanzania and let multiple computers and mobile devices connect to it without internet access.**
====================================


====================================
# Dar es Salaam to Dodoma Route Planner

This is a web-based application that helps users plan routes from Dar es Salaam to Dodoma in Tanzania. The application provides an interactive map, route visualization, and turn-by-turn directions.

## Features

- **Interactive Map:** Displays the route on a map using MapTiler Server.
- **Route Calculation:** Computes the best route between Dar es Salaam and Dodoma.
- **Turn-by-Turn Directions:** Provides detailed directions for each segment of the route.
- **Offline Capabilities:** Works without an internet connection after the initial setup.

## Technologies Used

- **Frontend:** HTML, CSS, JavaScript, MapLibre GL JS
- **Backend:** Node.js, Express
- **Routing Engine:** OSRM (Open Source Routing Machine) or Valhalla
- **Map Tiling:** MapTiler Server
- **Geospatial Data:** OpenStreetMap (.osm.pbf files)

## Installation and Setup

### Prerequisites

- Ubuntu PC
- Node.js and npm installed
- Docker (optional, for routing engine)
- MapTiler Server installed and running

### Steps

1. **Clone the Repository**

   ```bash
   git clone https://github.com/yourusername/route-planner.git
   cd route-planner
   ```

2. **Install Dependencies**

   ```bash
   npm install
   ```

3. **Configure Environment Variables**

   Create a `.env` file in the root directory and set the following variables:

   ```bash
   MAPTILER_SERVER_URL=http://localhost:3650
   OSRM_URL=http://localhost:5000
   VALHALLA_URL=http://localhost:8002
   ```

4. **Build and Run the Application**

   ```bash
   npm run build
   npm start
   ```

5. **Access the Application**

   Open your web browser and go to `http://localhost:3000`.

## Usage

1. Enter the starting point (Dar es Salaam) and destination (Dodoma) in the provided input fields.
2. Select the mode of transport (Driving, Walking, etc.).
3. Click on the "Calculate Route" button.
4. The map will display the calculated route, and the directions will be listed below.
5. For offline use, ensure all required data is downloaded and the routing engine is configured to work without internet access.

## Routing Architecture

The application supports multiple routing modes using either OSRM or Valhalla as the backend routing engine. The routing architecture is designed to be flexible and extensible, allowing for future integration of additional routing engines or modes.

### Supported Routing Modes

| Mode | Description |
| --- | --- |
| Driving | Car routing using OSRM or Valhalla |
| Walking | Pedestrian routing using OSRM or Valhalla |
| Cycling | Bicycle routing using OSRM or Valhalla |
| Motorcycle/Boda-boda | Motorcycle routing using OSRM or Valhalla |
| Aircraft | Great-circle routing for airplanes |
| Ship | Maritime routing for ships |
| MGR/SGR Train | Routing for Tanzania's MGR and SGR train services |

### Backend Configuration

The backend is configured using environment variables, allowing for easy customization of the routing engine and server URLs. The following variables are used:

- `ROUTING_ENGINE`: Specifies the routing engine to use (e.g., `valhalla` or `osrm`).
- `VALHALLA_URL`: The URL of the Valhalla routing server.
- `OSRM_URL`: The URL of the OSRM routing server.

### Route Resolution API

The backend provides an API for resolving routes based on user input. The API endpoint is `/api/v1/analytics/routes/resolve`, and it accepts a POST request with the following JSON body:

```json
{
  "mode": "driving",
  "points": [
    { "latitude": -6.7924, "longitude": 39.2083 },
    { "latitude": -6.8161, "longitude": 39.2695 }
  ]
}
```

The response includes the calculated route's geometry, distance, duration, and turn-by-turn instructions.

## Offline Functionality

The application is designed to work offline, with all routing and map rendering performed locally. To ensure full offline functionality:

- Download the necessary OpenStreetMap data for the desired region.
- Configure the routing engine (OSRM or Valhalla) to use the downloaded data.
- Start the routing engine locally on the specified port.
- Ensure the MapTiler Server is running and serving the map tiles.

## Limitations and Considerations

- The quality of the routing and map data depends on the underlying OpenStreetMap data and the configuration of the routing engine.
- For multimodal routing (e.g., combining driving and train), additional configuration and data may be required.
- The application does not currently support real-time traffic data or dynamic rerouting.

## Future Enhancements

- Integrate additional routing engines or modes as needed.
- Improve the user interface and user experience.
- Add support for real-time traffic data and dynamic rerouting.
- Expand the coverage area by downloading and processing more OpenStreetMap data.

## Conclusion

This route planner application provides a flexible and extensible solution for planning routes between Dar es Salaam and Dodoma. By leveraging open-source technologies and locally hosted services, the application ensures user privacy and data security while offering comprehensive routing capabilities.

==========================
From what we have done until now everything is running, lets do this task:
Now generate a markdown file that states/illustrate the complete, clear and easy to follow list of instructioins and comand guides for  setting up running 'Global Turn-by-Turn Routing Engines' valhalla and osrm from downloading their git repos and planet-261207.osm.pbf file, Processing planet-261207.osm.pbf for Valhalla and OSRM for both profiles/modes[driving, walking, bicycle, motorcycle/scooter, and ferry/train], Then connectig it to the frontend/backend. This will be helpful in case of any of these scenarios:
1. i got another pc and i want to repeat doing the complete set up 
2. i get the new .pbf map either whole world or continent[africa,asia,europ,n-america,s-america,australia,antactica]
3. i just want to run the project backend,frontend,maptilerserver and draw routes using either valhalla or osrm as i wish

Guide all processes clearly and easy to follow even for a beginner and lastly if there will be any unused/byproduct/caches/trash of files/folders generated you will show how to get rid of them so as to free space
- State clearly all the links
>NOTE: THIS GUIDE WILL BE REUSED REPEATEDLY FOR TEACHING, TRAINING, AND REAL-WORLD IMPLEMENTATION. THEREFORE, IT MUST BE SELF-SUSTAINING, COMPREHENSIVE, AND PRACTICAL, REQUIRING MINIMAL EXTERNAL SUPPORT OR CONTINUOUS REVISION.

now can we delete all the broken/unused caches and files/trash that we got along te way?

- add the 'routes provider' section in setttings page below 'Map Defaults' section which will be responsible for selection of either valhalla or osrm for map routes drawing
- then lets utilize the routings between different places
- And also when i click on routes from map control on dashboard it should draw the routes that have been fetched

===========
cd '/home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM' && ./scripts/build-graph.sh data/tanzania-latest.osm.pbf osrm-backend/profiles/foot.lua foot

cd '/home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM' && ./scripts/build-graph.sh data/tanzania-latest.osm.pbf osrm-backend/profiles/bicycle.lua bicycle

===
REMOVE DISPOSABLE OSRM BUILD CACHES ND DUPLICATES
rm -rf /tmp/osrm-backend '/home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/osrm-backend/build' '/home/kali/.cache/pip' '/home/kali/.cache/cmake' && find '/home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data' -mindepth 2 -type f -name 'region.osm.pbf' -delete && df -h /
===
START INDEPENDENT CONFIGURED VALHALLA PORT=8002
 cd '/home/kali/miradi/Global-Analytics&Situation-Awareness/Valhalla' &&
 ./scripts/start.sh

START OSRM DRIVING PROFILE INDEPENDENTLY ON PORT=5001
cd '/home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM' && 
OSRM_PROFILE=driving OSRM_PORT=5001 ./scripts/start.sh "$(pwd)/data/driving/region.osrm"

START OSRM WALKING PROFILE INDEPENDENTLY ON PORT=5002
cd '/home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM' && 
OSRM_PROFILE=foot OSRM_PORT=5002 ./scripts/start.sh "$(pwd)/data/foot/region.osrm"

START OSRM BICYCLE PROFILE INDEPENDENTLY ON PORT=5003
cd '/home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM' && 
OSRM_PROFILE=bicycle OSRM_PORT=5003 ./scripts/start.sh "$(pwd)/data/bicycle/region.osrm"
[
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.datasource_names
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.ebg_nodes
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.edges
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.fileIndex
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.geometry
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.icd
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.maneuver_overrides
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.ramIndex
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.tld
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.tls
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.turn_duration_penalties
  [2026-12-04T05:36:18] [warn] Missing/Broken File: /home/kali/miradi/Global-Analytics&Situation-Awareness/OSRM/data/bicycle/region.osrm.turn_weight_penalties
  [2026-12-04T05:36:18] [error] Required files are missing, cannot continue
]
=============================
That is really great where we have reached, it is a milestone now the route can be drawn by either osrm or valhalla to which i host the whole system locally..
- Now lets make the drawn route line clickable/hoverable to display the route name & details
- Make the map recognize when single clicked to open a small bubble-modal same as router planner modal for user to choose either to [copy latitude & longitude,send coordinate to route planner origin(latitude,longitude),send coordinate to route planner destination(latitude,longitude),]
- The sending coordinate option to route planner's origin or destination will be very useful to simplify custom route drawing
- After every 30 seconds these API calls below are triggered and once they are called the drawn route disappear and it require the user to draw route again which makes it not a user friendly thing, so lets work on solving this so as the route will disappears when the user click on 'clear route' action 
[
  http://localhost:5000/api/v1/analytics/kpis
  http://localhost:5000/api/v1/analytics/map-data
  http://localhost:5000/api/v1/analytics/severity
  http://localhost:5000/api/v1/analytics/time-series?days=7
  http://localhost:3650/api/maps/osm-bright-gl-style-master/style.json
]
=================
What are 'page-specific control lists still prevent irrelevant categories from appearing' and why are they irelevant
http://localhost:3650/api/maps/osm-bright-gl-style-master#2.95/-2.04/4.87
=================

- Lets add distinctive markers for route's origin and destinatioin this will help to track the begning and end of the path
- On maptiler webview when the map is already reset bearing to north and you keep on clicking the compass icon-button it toggles the map display between laying(front-to-back) vs standing, i want to utilize this feature if we can replicate/borrow the codes for this map animation
- correct the globe/mercator toggle since on the maptiler webview it toggles between rectangular-flat-display vs round-spherical-display of world map

=============


What It Does

• Heatmap: If layers.heatmap is truthy and hasn't been loaded yet (!layersLoadedRef.current.heatmap), it awaits loadHeatmap(map) and sets 'heatmap-layer' visibility to true; otherwise sets it to false.
• Routes: If layers.routes is truthy, it awaits loadRoutes(map) and sets 'routes-layer' visibility to true; otherwise sets it to false.
• Geofences: If layers.geofences is truthy and not yet loaded (!layersLoadedRef.current.geofences), it awaits loadGeofences(map) and sets visibility to true for both 'geofences-fill' and 'geofences-outline'; otherwise sets both to false.

Potential Issues to Watch For

• Repeated route loading: Unlike heatmap and geofences, loadRoutes(map) runs every time layers.routes is truthy and the effect re-runs, without checking a loaded ref.
• Race conditions & unmounted updates: Rapidly toggling layers can cause overlapping async calls to finish out of order or update state/layers after cleanup.
• Missing mapReady guard: mapReady is in the dependency array, so make sure map is initialized before load* or setLayerVisibility runs.

====
- when i double click on the map it should only zoom in and bypass the single click action
- additionally lets add markers to further distinguish origin and destination on top of current dots, for origin add [person running,car,train,aeroplane,bycycle,motorcycle,ship] depending on the active/selected mode. And let's use yellow geotag icon(location tag) like the standard one with hole on top and pointed down




-----------
