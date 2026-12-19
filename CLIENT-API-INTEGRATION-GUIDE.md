# Client API & Map Services Integration Guide

**Audience:** application developers and client organizations integrating map display, search, route calculation, and platform data into web or mobile products.

**Status:** this guide documents the APIs and behavior currently present in this project. It is not a claim that every feature offered by Google Maps is already implemented. Read the capability and limitations sections before building a production navigation product.

---

## 1. Services at a glance

| Service | Current integration path | Current status |
|---|---|---|
| Display an interactive map | MapLibre GL JS/Native-compatible style or raster tile URL supplied by the platform operator | Requires a reachable, configured MapTiler/style/tile host. The project is not itself a complete public map-style catalog or an issued-key service. |
| Locate/search platform records | `GET /api/v1/analytics/search?q=...` | Authenticated substring search over records in this platform. |
| Search named places | `GET /api/v1/geography/places/search?q=...` | Authenticated MapTiler geocoding proxy. Requires `MAPTILER_API_KEY` in the backend environment; coverage and terms depend on the provider. |
| Display platform features | `GET /api/v1/analytics/map-data`, or the events/assets/devices GeoJSON endpoints | Authenticated. Returns records the signed-in user is permitted to see. |
| Calculate a route | `POST /api/v1/analytics/routes/resolve` | Authenticated. Driving, walking, cycling, and motorcycle requests use the selected route engine when configured. OSRM motorcycle requests use its driving profile. Inspect `engine` and `warning` on every response. |
| Ferry/ship, train, aircraft lines | Same route-resolve endpoint with the corresponding mode | Currently waypoint or great-circle geometry, not dependable graph-based navigation; no turn instructions or ETA are promised. |
| Live device position/navigation | Socket.IO namespaces provide selected platform record updates | There is no public GPS/device-location ingestion API, complete navigation session API, off-route detection, or guaranteed live rerouting service in the current implementation. |

The backend is currently a JWT-authenticated application API. It does **not** yet issue developer API keys, separate customer tenants, usage plans, per-key quotas, billing, or a public self-service developer portal. A platform administrator must provision a user account. Do not describe the current service as an unrestricted Google Maps equivalent.

---

## 2. Obtain access and deployment details

Contact the platform operator to receive:

1. Your environment's API base URL, for example `https://api.your-domain.example/api/v1`.
2. An active user account with the least-privilege role required by your integration.
3. The map style URL (MapTiler style JSON) or raster tile template, attribution text, and any map access restrictions.
4. Confirmation that the required routing graph/profile is installed for your service area and travel mode.
5. The production terms, data-retention rules, availability expectations, and support contact.

Use a separate test environment and account before production. Do not use the example development administrator credentials from the project README on an internet-facing deployment.

Set these values in your own application configuration. The `.example` hostname is a placeholder:

```text
API_BASE_URL=https://api.your-domain.example/api/v1
MAP_STYLE_URL=https://maps.your-domain.example/styles/your-style/style.json
```

Do not put database credentials, JWT signing secrets, or private server credentials in a browser or mobile application. The access token is a user credential; store it using the secure session mechanism appropriate to your app and never log it.

---

## 3. Authentication

### 3.1 Sign in

```http
POST {API_BASE_URL}/auth/login
Content-Type: application/json
```

```json
{
  "email": "developer-user@example.com",
  "password": "provided-out-of-band"
}
```

A successful response follows the standard envelope and includes `data.accessToken`, `data.refreshToken`, and `data.user`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { "id": 12, "email": "developer-user@example.com" },
    "accessToken": "<short-lived-access-token>",
    "refreshToken": "<refresh-token>"
  }
}
```

Use the access token on authenticated requests:

```http
Authorization: Bearer <accessToken>
```

### 3.2 Refresh and sign out

Refresh before or after an access-token expiry by sending the refresh token:

```http
POST {API_BASE_URL}/auth/refresh
Content-Type: application/json

{"refreshToken":"<refresh-token>"}
```

The refresh endpoint rotates tokens. Replace both stored tokens with the returned values. To sign out, call `POST {API_BASE_URL}/auth/logout` with the access token and, if available, the refresh token in the JSON body.

### 3.3 Quick API smoke test with curl

Set the environment base URL to the API root including `/api/v1`, then sign in and copy the returned access token into the next request. Use a test account supplied by the operator:

```bash
export API_BASE_URL='https://api.your-domain.example/api/v1'
curl -sS "$API_BASE_URL/health"

curl -sS -X POST "$API_BASE_URL/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"developer-user@example.com","password":"YOUR_TEST_PASSWORD"}'
```

After extracting `accessToken` from the login response, test search or route resolution with `Authorization: Bearer ...`. Never save real credentials or tokens into source control or shared shell history.

### 3.4 Roles and permissions

Read APIs require an active authenticated user. Write APIs additionally require a role such as Operator, Admin, or Super Admin, depending on the route; destructive operations are more restricted. A `401` means the request is unauthenticated or the token is invalid/expired. A `403` means the account lacks permission. Ask the operator to provision a suitable role—do not try to work around role checks.

---

## 4. Standard response and errors

Most API responses use this envelope:

```json
{"success":true,"message":"Success","data":{}}
```

Errors generally use:

```json
{"success":false,"message":"Explanation","data":null}
```

Useful HTTP statuses include `200` (success), `201` (created), `400` (invalid request), `401` (authentication), `403` (permission), `404` (not found), `429` (rate limit), and `500` (server error). The current backend applies a global limit of 1,000 requests per 15-minute window per client IP. This is a platform-wide safeguard, not a contracted per-customer quota; ask the operator before designing high-volume polling.

For retryable network/`5xx` errors, use bounded exponential backoff and jitter. Do not endlessly retry `400`, `401`, or `403` responses. Treat `data.warning`, missing geometry, null distance/duration, and `engine: "fallback"` as meaningful routing status—not as successful turn-by-turn directions.

---

## 5. Display a map

The API provides a tile route at:

```text
GET {API_BASE_URL}/tiles/{z}/{x}/{y}.png
```

It currently returns raster tile bytes from configured MBTiles when the tile exists, and the route is not protected by JWT. A `204` response can mean a tile is absent. This endpoint alone is not a complete MapLibre style: the client also needs a valid style JSON (sources, layers, fonts/sprites as required), attribution, and reachable assets. The frontend's MapTiler configuration and this backend tile route are distinct deployment paths; have the operator confirm the exact working style URL and tile template for your environment before integration.

Example with MapLibre GL JS and a platform-issued style URL:

```js
import maplibregl from 'maplibre-gl';

const map = new maplibregl.Map({
  container: 'map',
  style: import.meta.env.VITE_MAP_STYLE_URL,
  center: [39.2083, -6.7924], // [longitude, latitude]
  zoom: 10,
});
```

Do not assume the project API base is also the MapTiler base. The operator should give you a public HTTPS style URL such as `https://maps.your-domain.example/styles/your-style/style.json`, or a complete raster style configuration using the tile endpoint. Use the approved attribution, respect the map-data provider's license and tile-use policy, and avoid bulk downloading tiles unless the operator explicitly allows it.

### Add platform data to a map

`GET /analytics/map-data` returns separate GeoJSON feature collections for events, assets, and devices. It requires a bearer token. Example:

```http
GET {API_BASE_URL}/analytics/map-data
Authorization: Bearer <accessToken>
```

The response data has this shape:

```json
{
  "events": {"type":"FeatureCollection","features":[]},
  "assets": {"type":"FeatureCollection","features":[]},
  "devices": {"type":"FeatureCollection","features":[]}
}
```

This endpoint currently caps each collection at 5,000 records. For larger datasets or incremental loading, request a product/API change rather than assuming this endpoint provides viewport pagination.

Other GeoJSON endpoints:

- `GET /events/geojson`
- `GET /assets/geojson`
- `GET /devices/geojson`
- `GET /analytics/heatmap`
- `GET /analytics/routes`
- `GET /analytics/geofences`

All of these require authentication. The response is wrapped in `data`; read the controller's endpoint-specific filters and permissions for any additional constraints.

---

## 6. Search and location lookup

### Platform record search

```http
GET {API_BASE_URL}/analytics/search?q=dar%20es%20salaam
Authorization: Bearer <accessToken>
```

Example `data` entries:

```json
[
  {"type":"city","id":7,"name":"Dar es Salaam","lat":-6.8,"lng":39.2},
  {"type":"asset","id":23,"name":"Vehicle 23","lat":-6.79,"lng":39.21}
]
```

Search currently performs substring matching across event titles/types/country fields, asset names/types, device names/IDs, and country/region/city names. It returns up to ten matches per category. Coordinates can be absent for records without coordinates. This platform-record search is distinct from the MapTiler geocoding endpoint below.

### General place-name search

The map UI searches place suggestions as the user types. Integrations can use the same authenticated API:

```http
GET {API_BASE_URL}/geography/places/search?q=Dar%20es%20Salaam
Authorization: Bearer <accessToken>
```

Successful `data` contains up to six provider results:

```json
{
  "places": [
    {"id":"place-id","type":"place","name":"Dar es Salaam","label":"Dar es Salaam, Tanzania","placeType":"place","lat":-6.8,"lng":39.2}
  ],
  "available": true
}
```

The backend proxies MapTiler Geocoding and keeps `MAPTILER_API_KEY` server-side. If the key is not configured, the endpoint responds with `available: false` and an empty result list; configure the key in `backend/.env` and restart the API. Provider coverage, licensing, request limits, and attribution are subject to the MapTiler account/terms. This endpoint searches place names and addresses but is not reverse geocoding.

Geography reference data is available through authenticated endpoints:

- `GET /geography/continents`
- `GET /geography/countries`
- `GET /geography/regions`
- `GET /geography/cities`
- `GET /geography/districts`

Use supported hierarchy filters such as `countryId`, `regionId`, and `cityId` where applicable. These endpoints query the platform's stored geography records; they do not convert an arbitrary address into coordinates.

---

## 7. Route calculation

### Request

```http
POST {API_BASE_URL}/analytics/routes/resolve
Authorization: Bearer <accessToken>
Content-Type: application/json
```

```json
{
  "mode": "driving",
  "points": [
    {"latitude": -6.7924, "longitude": 39.2083},
    {"latitude": -6.8161, "longitude": 39.2695}
  ]
}
```

Coordinates in request points are named `latitude` and `longitude`. Returned GeoJSON uses standard coordinate order `[longitude, latitude]`.

Supported mode names/aliases include:

| Request mode | Current behavior |
|---|---|
| `driving` | Uses Valhalla `auto` or OSRM driving graph, depending on the configured provider. |
| `walking` | Uses Valhalla `pedestrian` or the configured OSRM foot endpoint. Verify the OSRM deployment/profile: the current OSRM adapter constructs a `/route/v1/driving/` URL even for foot/bicycle endpoints. |
| `cycling` / `bicycle` | Uses Valhalla `bicycle` or configured OSRM bicycle endpoint; same OSRM profile-path caveat applies. |
| `motorcycle` / `motorbike` / `boda-boda` aliases | Uses Valhalla `motor_scooter`; OSRM currently uses its driving server/profile, which is not motorcycle-specific. The literal `scooter` alias is not currently normalized by the API. Validate locally and do not claim motorcycle-specific restrictions/roads without a dedicated profile. |
| `ship` / `ferry` / `boat` | Connects supplied waypoints with a straight segment; warns that coastlines are not graph-routed. It is not a safe navigable ferry itinerary. |
| `train` / `rail` | Connects supplied rail waypoints; warns that no railway graph is configured. Not timetable-aware or graph-routed. |
| `aircraft` / `plane` | Draws a great-circle line and estimates distance. No flight plan, airspace, altitude, weather, duration, or instructions. |

A route response's `data` commonly contains:

```json
{
  "geometry": {"type":"LineString","coordinates":[[39.2083,-6.7924],[39.22,-6.80]]},
  "distance": 4200,
  "duration": 620,
  "instructions": [{"text":"Continue on Example Road","distance":300,"duration":45}],
  "engine": "valhalla",
  "mode": "driving"
}
```

`distance` is in meters and `duration` in seconds when provided. The exact instruction shape and availability depend on the routing engine. Special waypoint modes and fallback results may return no duration/instructions. Inspect the response fields; do not infer graph routing solely because a line was returned.

### JavaScript example

```js
async function resolveRoute({ apiBaseUrl, accessToken, mode, points }) {
  const response = await fetch(`${apiBaseUrl}/analytics/routes/resolve`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ mode, points }),
  });

  const body = await response.json();
  if (!response.ok || !body.success) {
    throw new Error(body.message || `Route request failed (${response.status})`);
  }

  const route = body.data;
  if (route.warning || route.engine === 'fallback' || !route.geometry) {
    // Show an honest unavailable/degraded-routing message to the user.
    console.warn(route.warning || 'No route geometry returned');
  }
  return route;
}
```

### Provider status and selection

- `GET /analytics/routing-provider` reports configured provider and engine reachability checks. Requires authentication.
- `PUT /analytics/routing-provider` accepts `{"provider":"valhalla"}` or `{"provider":"osrm"}` and changes a platform-wide setting. It should be restricted to trusted administrators in client integrations; do not expose this operation as a customer preference unless the deployment has been designed for that use.

The backend can try the alternate engine after an error and may return straight-line fallback geometry if engines fail. The API response's `engine` and `warning` are essential for determining whether a route is road-network-derived.

For local graph installation and offline engine operation, see [GLOBAL-TURN-BY-TURN-ROUTING-SETUP.md](GLOBAL-TURN-BY-TURN-ROUTING-SETUP.md). A running routing daemon does not guarantee global coverage: its graph must be built from suitable data, and each required profile must be prepared and tested.

---

## 8. Live updates and navigation

### Existing Socket.IO update streams

Socket.IO connects to the backend host (path `/socket.io`) and authenticates with the access token in the handshake:

```js
import { io } from 'socket.io-client';

const eventsSocket = io('https://api.your-domain.example/events', {
  path: '/socket.io',
  auth: { token: accessToken },
  transports: ['websocket', 'polling'],
});

eventsSocket.on('event:new', (event) => console.log('New event', event));
eventsSocket.on('event:update', (event) => console.log('Updated event', event));
eventsSocket.on('event:delete', ({ id }) => console.log('Deleted event', id));
```

Available namespaces and observed update events:

- `/events`: `event:new`, `event:update`, `event:delete`
- `/assets`: `asset:update`, `asset:moved`
- `/devices`: namespace exists; confirm the deployed event contract before relying on device updates
- `/alerts`: `alert:new`, `alert:update`

Namespace access is role-gated. These streams broadcast platform record changes; they are not a client GPS telemetry ingestion contract. Configure production CORS for your exact application origins and use HTTPS/WSS.

### What "live navigation" means today

The route endpoint resolves a fixed set of points. It does not currently create a navigation session or accept continuous GPS fixes. A client can request browser/device location with the operating system's permission prompt and display it locally, but this project does not provide a complete supported API for uploading that position, map matching, road-snapped current position, off-route alerts, traffic-aware ETA, automatic rerouting, spoken turn guidance, or trip history.

Before advertising live navigation or fleet tracking to customers, implement and test a versioned location-ingestion/session API, authorization scoped to each customer/device, rate and payload limits, data retention/consent controls, reliable update delivery, and rerouting behavior. Use secure transport and follow local privacy law. Do not send sensitive location traces to this API until the operator has confirmed the applicable retention and access policy.

---

## 9. Other useful endpoints

All paths below are relative to `{API_BASE_URL}`. Unless marked public, they require a bearer token.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Liveness check; public. |
| `GET` | `/status` | Basic service status; public. |
| `GET` | `/events?page=1&limit=50` | Paginated events; supports filters implemented by the API. |
| `GET` | `/events/{id}` | Event details. |
| `GET` | `/assets?page=1&limit=50` | Paginated assets. |
| `GET` | `/assets/{id}/tracks` | Stored asset track records. |
| `GET` | `/devices` | Device records. |
| `GET` | `/alerts?page=1&limit=50` | Alerts. |
| `GET` | `/analytics/kpis` | Dashboard KPIs. |
| `GET` | `/analytics/time-series?days=7` | Analytics time series. |
| `GET` | `/geography/places/search?q=...` | MapTiler-backed place-name/address search; requires backend `MAPTILER_API_KEY`. |
| `GET` | `/analytics/map-data` | Platform event/asset/device GeoJSON data. |
| `GET` | `/tiles/{z}/{x}/{y}.png` | Raster tile endpoint; public in current code, but requires configured MBTiles and is not a complete style service. |

Write endpoints exist for certain records but are role-restricted. Consult the operator and endpoint implementation before relying on a request schema; do not assume that every model field is a supported public contract.

---

## 10. Production integration checklist

Before onboarding external developers or end users, the service operator should verify and publish:

- [ ] Stable HTTPS API and map hosts, DNS, certificates, reverse proxy, health monitoring, backups, and support contact.
- [ ] A proper developer identity model: API keys/OAuth or client credentials, customer/tenant isolation, key revocation, per-key quotas, audit trails, and rotation. Current JWT login is user-account based.
- [ ] A complete, versioned OpenAPI document. The checked-in generated API description is not a complete reference for every route.
- [ ] CORS allow-list for approved client origins; production Socket.IO CORS must be configured too.
- [ ] Explicit route-service coverage, installed PBF date/area, graph profile, fallback policy, response semantics, and service-level expectations.
- [ ] Tests for every mode and supported region. In particular validate OSRM walking/cycling profile paths and motorcycle behavior before offering them.
- [ ] Correct, attributable map styles/tiles and clear MapTiler/OSM/data licensing terms.
- [ ] Address geocoding/reverse geocoding only if a real geocoder has been integrated; platform substring search is not a substitute.
- [ ] Location-data consent, retention, deletion, access logging, and incident-response policy before accepting user/device traces.
- [ ] A real navigation/location stream contract before promising live navigation or real-time fleet tracking.
- [ ] Safe limits for pagination, route points, payload size, request volume, and abusive clients.

### Mode readiness summary

| Product claim | Current evidence | Do not claim until implemented/tested |
|---|---|---|
| Map viewing | MapLibre frontend and MapTiler/MBTiles paths exist | Publicly managed map product with customer API keys, style guarantees, quota/support and tested tile URLs |
| Locate/search | Authenticated database search plus MapTiler-backed place-name/address search | Reverse geocoding and guaranteed provider-wide address coverage |
| Driving route | OSRM/Valhalla adapters exist | Guaranteed coverage, traffic, toll/avoidance semantics, live ETA, production SLA |
| Walking/cycling | Valhalla costing and separate OSRM endpoints intended | Correct OSRM profile behavior and local graph coverage must be verified |
| Motorcycle/scooter | Valhalla `motor_scooter`; OSRM driving fallback | Dedicated restrictions, safe motorcycle map-matching, scooter-specific network coverage |
| Ferry/train | Waypoint line output | Graph-based route discovery, timetable, schedules, ticketing, safety/navigation data |
| Aircraft | Great-circle drawing | Flight planning, airway/airspace/terrain/weather/altitude/clearance services |
| Live navigation | Socket.IO record-update streams and route resolution | Continuous GPS ingestion, map matching, off-route detection, automatic rerouting, voice guidance |

---

## 11. Troubleshooting

- **401 Unauthorized:** check `API_BASE_URL`, token expiry, `Authorization: Bearer ...`, and refresh flow.
- **403 Forbidden:** ask the operator to grant the minimum required role; the account may not access a Socket.IO namespace or write endpoint.
- **429 Too Many Requests:** reduce polling, cache data where allowed, use bounded backoff, and ask the operator for an approved integration quota.
- **Map is blank:** verify the MapTiler style URL or full raster style, browser network/CORS errors, tile host reachability, attribution, and that the deployment is serving the expected MBTiles. A backend tile endpoint is not itself a style JSON.
- **Route is a straight line or has no instructions:** inspect `engine` and `warning`; verify engine health, coverage, profile graph, and mode. Fallback geometry must not be presented as turn-by-turn navigation.
- **Walking/cycling fails on OSRM:** verify the relevant service endpoint and its profile path with the operator; current adapter behavior requires deployment-level validation.
- **Search doesn't find a street/address:** current search covers platform records, not arbitrary address geocoding.
- **No live location updates:** current Socket.IO events are record-change streams; there is no verified public GPS ingestion flow in this version.

---

## 12. Project references

- [README.md](README.md) — local project quick start and architecture.
- [GLOBAL-TURN-BY-TURN-ROUTING-SETUP.md](GLOBAL-TURN-BY-TURN-ROUTING-SETUP.md) — local OSRM/Valhalla graph setup and engine operations.
- [backend/routes/index.js](backend/routes/index.js) — main API route mounting.
- [backend/routes/analytics.js](backend/routes/analytics.js) — analytics and route-resolve routes.
- [backend/services/routingService.js](backend/services/routingService.js) — actual routing mode/provider behavior.
- [backend/socket/socketServer.js](backend/socket/socketServer.js) — Socket.IO authentication and namespace roles.
