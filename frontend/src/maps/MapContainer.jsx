import { useEffect, useRef, useCallback, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import Supercluster from 'supercluster';
import api from '../services/api';
import { useMapStore } from '../store/mapStore';
import { useSettingsStore } from '../store/settingsStore';
import MapControls from './MapControls';
import MapLegend from './MapLegend';
import ThreeOverlay from '../threejs/ThreeOverlay';
import styles from './MapContainer.module.css';

// const TILE_BASE_URL = `${import.meta.env.VITE_RASTER_MAP_URL || ''}/dunia_basic/{z}/{x}/{y}.jpg`;
// const MAPTILER_STYLE_URL = `${import.meta.env.VITE_VECTOR_MAP_URL}/dunia_basic/style.json` || 'http://localhost:3650/styles/basic/style.json';
const TILE_BASE_URL = `${import.meta.env.VITE_RASTER_MAP_URL}/osm-bright-gl-style-master/tiles.json` || 'http://localhost:3650/api/maps/osm-bright-gl-style-master/tiles.json';
const MAPTILER_STYLE_URL = `${import.meta.env.VITE_VECTOR_MAP_URL}/osm-bright-gl-style-master/style.json` || 'http://localhost:3650/api/maps/osm-bright-gl-style-master/style.json';

const OFFLINE_STYLE = {
  version: 8,
  sources: {
    mbtiles: {
      type: 'raster',
      tiles: [TILE_BASE_URL],
      tileSize: 256,
      attribution: '© MBTiles / Global Analytics',
    },
  },
  layers: [{ id: 'mbtiles', type: 'raster', source: 'mbtiles' }],
};

const OSM_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

const SEVERITY_COLORS = {
  Info: '#3b82f6', Low: '#22c55e', Medium: '#eab308', High: '#f97316', Critical: '#ef4444',
};

export default function MapContainer({ mapData, onObjectClick, controlKeys, assetTypeFilters = [] }) {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);
  const searchMarkerRef = useRef(null);
  const clusterRef = useRef(null);
  const markersRef = useRef([]);
  const layersLoadedRef = useRef({ heatmap: false, routes: false, geofences: false });
  const [mapReady, setMapReady] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [styleError, setStyleError] = useState(false);
  const [activeAssetType, setActiveAssetType] = useState(null);
  const [routePlannerOpen, setRoutePlannerOpen] = useState(false);
  const [routeMode, setRouteMode] = useState(localStorage.getItem('routeMode') || 'driving');
  const [routeOrigin, setRouteOrigin] = useState(() => {
    try { return JSON.parse(localStorage.getItem('routeOrigin')) || { latitude: '-6.7924', longitude: '39.2083' }; }
    catch (_) { return { latitude: '-6.7924', longitude: '39.2083' }; }
  });
  const [routeDestination, setRouteDestination] = useState(() => {
    try { return JSON.parse(localStorage.getItem('routeDestination')) || { latitude: '-6.8161', longitude: '39.2695' }; }
    catch (_) { return { latitude: '-6.8161', longitude: '39.2695' }; }
  });
  const [routeResult, setRouteResult] = useState(() => {
    try { return JSON.parse(localStorage.getItem('customRouteResult')) || null; }
    catch (_) { return null; }
  });
  const [customRouteGeoJSON, setCustomRouteGeoJSON] = useState(() => {
    try { return JSON.parse(localStorage.getItem('customRouteGeoJSON')) || null; }
    catch (_) { return null; }
  });
  const { center, zoom, layers, setSelectedObject } = useMapStore();
  const searchedPlace = useMapStore((state) => state.searchedPlace);
  const { mapMode, projectionMode, setProjectionMode, routeProvider } = useSettingsStore();
  const mapDataRef = useRef(mapData);

  useEffect(() => { mapDataRef.current = mapData; }, [mapData]);

  const clearMarkers = useCallback(() => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
  }, []);

  const upsertGeoJSONLayer = useCallback((map, sourceId, layerConfigs, geojson) => {
    if (map.getSource(sourceId)) {
      map.getSource(sourceId).setData(geojson);
    } else {
      map.addSource(sourceId, { type: 'geojson', data: geojson });
      layerConfigs.forEach((cfg) => {
        if (!map.getLayer(cfg.id)) map.addLayer(cfg);
      });
    }
  }, []);

  const loadHeatmap = useCallback(async (map) => {
    try {
      const { data } = await api.get('/analytics/heatmap');
      if (!data.success) return;
      upsertGeoJSONLayer(map, 'heatmap-source', [
        {
          id: 'heatmap-layer',
          type: 'heatmap',
          source: 'heatmap-source',
          paint: {
            'heatmap-weight': ['get', 'weight'],
            'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 9, 3],
            'heatmap-color': [
              'interpolate', ['linear'], ['heatmap-density'],
              0, 'rgba(33,102,172,0)',
              0.2, 'rgb(59,130,246)',
              0.4, 'rgb(34,197,94)',
              0.6, 'rgb(234,179,8)',
              0.8, 'rgb(249,115,22)',
              1, 'rgb(239,68,68)',
            ],
            'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 2, 9, 20],
            'heatmap-opacity': 0.7,
          },
        },
      ], data.data);
      layersLoadedRef.current.heatmap = true;
    } catch (err) {
      console.warn('Heatmap load failed:', err);
    }
  }, [upsertGeoJSONLayer]);

  const loadRoutes = useCallback(async (map) => {
    try {
      const { data } = await api.get('/analytics/routes');
      if (!data.success) return;
      upsertGeoJSONLayer(map, 'routes-source', [
        {
          id: 'routes-layer',
          type: 'line',
          source: 'routes-source',
          paint: { 'line-color': '#3b82f6', 'line-width': 2, 'line-opacity': 0.8 },
          layout: { 'line-cap': 'round', 'line-join': 'round' },
        },
      ], data.data);
      attachRouteInteractions(map);
      layersLoadedRef.current.routes = true;
    } catch (err) {
      console.warn('Routes load failed:', err);
    }
  }, [upsertGeoJSONLayer]);

  const loadGeofences = useCallback(async (map) => {
    try {
      const { data } = await api.get('/analytics/geofences');
      if (!data.success) return;
      upsertGeoJSONLayer(map, 'geofences-source', [
        {
          id: 'geofences-fill',
          type: 'fill',
          source: 'geofences-source',
          paint: { 'fill-color': '#3b82f6', 'fill-opacity': 0.15 },
        },
        {
          id: 'geofences-outline',
          type: 'line',
          source: 'geofences-source',
          paint: { 'line-color': '#3b82f6', 'line-width': 2, 'line-dasharray': [2, 2] },
        },
      ], data.data);
      layersLoadedRef.current.geofences = true;
    } catch (err) {
      console.warn('Geofences load failed:', err);
    }
  }, [upsertGeoJSONLayer]);

  const setLayerVisibility = useCallback((map, layerId, visible) => {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none');
    }
  }, []);

  const resetNorth = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    const bearing = typeof map.getBearing === 'function' ? map.getBearing() : 0;
    const pitch = typeof map.getPitch === 'function' ? map.getPitch() : 0;

    if (Math.abs(bearing) > 0.1) {
      map.easeTo({ bearing: 0, pitch: 0, duration: 900 });
    } else {
      map.easeTo({ bearing: 0, pitch: pitch < 10 ? 55 : 0, duration: 900 });
    }
  }, []);

  const toggleProjectionMode = useCallback(() => {
    const map = mapRef.current;
    const nextMode = projectionMode === 'globe' ? 'mercator' : 'globe';
    setProjectionMode(nextMode);
    if (map && typeof map.setProjection === 'function') {
      map.setProjection({ name: nextMode });
    }
  }, [projectionMode, setProjectionMode]);

  const renderMarkers = useCallback((map, data) => {
    clearMarkers();
    if (!data) return;

    const features = [];
    const categoryEnabled = (category) => !controlKeys || controlKeys.includes(category);
    if (categoryEnabled('events') && layers.events && data.events?.features) features.push(...data.events.features);
    if (categoryEnabled('assets') && layers.assets && data.assets?.features) {
      const assetFeatures = activeAssetType
        ? data.assets.features.filter((feature) => feature.properties.assetType === activeAssetType)
        : data.assets.features;
      features.push(...assetFeatures);
    }
    if (categoryEnabled('devices') && layers.devices && data.devices?.features) features.push(...data.devices.features);
    if (features.length === 0) return;

    const addMarker = (feature) => {
      const [lng, lat] = feature.geometry.coordinates;
      const color = feature.properties.color || SEVERITY_COLORS[feature.properties.severity] || '#3b82f6';
      const el = document.createElement('div');
      el.className = styles.marker;
      el.style.backgroundColor = color;
      el.style.boxShadow = `0 0 8px ${color}80`;
      if (feature.properties.severity === 'Critical') el.classList.add(styles.pulse);

      const locationParts = [
        feature.properties.district,
        feature.properties.city,
        feature.properties.region,
        feature.properties.country,
      ].filter(Boolean);
      const movementDetails = feature.properties.type === 'asset'
        ? `<div style="color:#b8c4d6; margin-top:3px;">Speed: ${feature.properties.speed ?? '—'} • Heading: ${feature.properties.heading ?? '—'}</div>`
        : '';
      const tooltipHtml = `
        <div style="min-width:180px; max-width:240px; font-size:12px; line-height:1.5; color:#e5eefb;">
          <div style="font-weight:700; margin-bottom:4px;">${feature.properties.name || 'Unknown location'}</div>
          <div>${feature.properties.eventType || feature.properties.assetType || feature.properties.deviceType || feature.properties.type || 'Location'}</div>
          <div style="color:#a9b9cf; margin-top:3px;">${locationParts.join(' • ') || feature.properties.address || 'Location not assigned'}</div>
          ${feature.properties.address ? `<div style="color:#a9b9cf;">${feature.properties.address}</div>` : ''}
          ${movementDetails}
          <div style="margin-top:3px; color:#b8c4d6;">${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}</div>
        </div>
      `;

      const popup = new maplibregl.Popup({ offset: 18, closeButton: false, className: 'event-marker-popup' }).setHTML(tooltipHtml);
      const marker = new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).addTo(map);

      const showPopup = () => {
        popup.setLngLat([lng, lat]);
        popup.addTo(map);
      };
      const hidePopup = () => popup.remove();

      el.addEventListener('mouseenter', showPopup);
      el.addEventListener('mouseleave', hidePopup);
      el.addEventListener('focus', showPopup);
      el.addEventListener('blur', hidePopup);
      el.addEventListener('click', () => {
        setSelectedObject(feature.properties);
        onObjectClick?.(feature.properties);
        showPopup();
      });
      markersRef.current.push(marker);
    };

    if (layers.clusters && features.length > 50) {
      if (!clusterRef.current) clusterRef.current = new Supercluster({ radius: 60, maxZoom: 16 });
      clusterRef.current.load(features);
      const bounds = map.getBounds();
      const clusters = clusterRef.current.getClusters(
        [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()],
        Math.floor(map.getZoom())
      );
      clusters.forEach((feature) => {
        const [lng, lat] = feature.geometry.coordinates;
        if (feature.properties.cluster) {
          const el = document.createElement('div');
          el.className = styles.cluster;
          el.textContent = feature.properties.point_count;
          el.addEventListener('click', () => {
            map.flyTo({ center: [lng, lat], zoom: clusterRef.current.getClusterExpansionZoom(feature.properties.cluster_id) });
          });
          markersRef.current.push(new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).addTo(map));
        } else {
          addMarker(feature);
        }
      });
    } else {
      features.forEach(addMarker);
    }
  }, [clearMarkers, layers, onObjectClick, setSelectedObject, activeAssetType, controlKeys]);

  const routePopupRef = useRef(null);
  const coordinatePopupRef = useRef(null);
  const routeEventsRef = useRef([]);
  const routeOriginMarkerRef = useRef(null);
  const routeDestinationMarkerRef = useRef(null);

  const clearRouteEndpointMarkers = useCallback(() => {
    routeOriginMarkerRef.current?.remove();
    routeDestinationMarkerRef.current?.remove();
    routeOriginMarkerRef.current = null;
    routeDestinationMarkerRef.current = null;
  }, []);

  const drawRouteEndpointMarkers = useCallback((map) => {
    clearRouteEndpointMarkers();
    const origin = [parseFloat(routeOrigin.longitude), parseFloat(routeOrigin.latitude)];
    const destination = [parseFloat(routeDestination.longitude), parseFloat(routeDestination.latitude)];
    if (!origin.every(Number.isFinite) || !destination.every(Number.isFinite)) return;

    const modeIcons = {
      walking: '🚶',
      driving: '🚗',
      train: '🚆',
      aircraft: '✈️',
      cycling: '🚲',
      motorcycle: '🏍️',
      ship: '🚢',
    };

    const originEl = document.createElement('div');
    originEl.className = styles.routeOriginMarker;
    originEl.innerHTML = `<div class="${styles.routeOriginIcon}">${modeIcons[routeMode] || '📍'}</div>`;
    originEl.title = `Route Origin • ${routeMode}`;

    const destinationEl = document.createElement('div');
    destinationEl.className = styles.routeDestinationMarker;
    destinationEl.innerHTML = `<div class="${styles.routeDestinationPin}"><span></span></div>`;
    destinationEl.title = 'Route Destination';

    routeOriginMarkerRef.current = new maplibregl.Marker({ element: originEl }).setLngLat(origin).addTo(map);
    routeDestinationMarkerRef.current = new maplibregl.Marker({ element: destinationEl }).setLngLat(destination).addTo(map);
  }, [routeOrigin, routeDestination, clearRouteEndpointMarkers, routeMode]);

  const attachRouteInteractions = useCallback((map) => {
    routeEventsRef.current.forEach(({ type, layer, handler }) => {
      if (map.getLayer(layer)) map.off(type, layer, handler);
    });
    routeEventsRef.current = [];

    const layerIds = ['routes-layer', 'custom-route-layer'].filter((id) => map.getLayer(id));
    if (!layerIds.length) return;

    if (routePopupRef.current) routePopupRef.current.remove();
    const popup = new maplibregl.Popup({ closeButton: true, closeOnClick: false, offset: 12, className: 'route-marker-popup' }).setMaxWidth('260px');
    routePopupRef.current = popup;

    const events = [];
    layerIds.forEach((layerId) => {
      const enter = () => { map.getCanvas().style.cursor = 'pointer'; };
      const leave = () => { map.getCanvas().style.cursor = ''; popup.remove(); };
      const move = (e) => {
        const features = map.queryRenderedFeatures(e.point, { layers: [layerId] });
        if (!features.length) return;
        const properties = features[0].properties || {};
        const distance = properties.distance != null ? `${(Number(properties.distance) / 1000).toFixed(2)} km` : '';
        const duration = properties.duration != null ? `${Math.round(Number(properties.duration) / 60)} min` : '';
        popup.setLngLat(e.lngLat).setHTML(`
          <div style="font-size:12px;line-height:1.5;color:#e5eefb">
            <div style="font-weight:700;margin-bottom:3px">${properties.name || 'Route'}</div>
            ${properties.mode ? `<div>Mode: ${properties.mode}</div>` : ''}
            ${properties.provider || properties.engine ? `<div>Provider: ${properties.provider || properties.engine}</div>` : ''}
            ${distance || duration ? `<div>${[distance, duration].filter(Boolean).join(' • ')}</div>` : ''}
            ${properties.status ? `<div>Status: ${properties.status}</div>` : ''}
          </div>`).addTo(map);
      };
      const click = (e) => {
        const features = map.queryRenderedFeatures(e.point, { layers: [layerId] });
        if (!features.length) return;
        const properties = features[0].properties || {};
        const distance = properties.distance != null ? `${(Number(properties.distance) / 1000).toFixed(2)} km` : 'Not available';
        const duration = properties.duration != null ? `${Math.round(Number(properties.duration) / 60)} min` : 'Not available';
        popup.setLngLat(e.lngLat).setHTML(`
          <div style="min-width:200px;font-size:12px;line-height:1.6;color:#e5eefb">
            <div style="font-weight:700;font-size:13px;margin-bottom:4px">${properties.name || 'Route'}</div>
            <div>Mode: ${properties.mode || 'driving'}</div>
            <div>Provider: ${properties.provider || properties.engine || 'routing engine'}</div>
            <div>Distance: ${distance}</div>
            <div>Duration: ${duration}</div>
            ${properties.status ? `<div>Status: ${properties.status}</div>` : ''}
          </div>`).addTo(map);
      };

      map.on('mouseenter', layerId, enter);
      map.on('mousemove', layerId, move);
      map.on('mouseleave', layerId, leave);
      map.on('click', layerId, click);
      events.push(
        { type: 'mouseenter', layer: layerId, handler: enter },
        { type: 'mousemove', layer: layerId, handler: move },
        { type: 'mouseleave', layer: layerId, handler: leave },
        { type: 'click', layer: layerId, handler: click },
      );
    });
    routeEventsRef.current = events;
  }, []);

  const resolveAndDrawRoute = useCallback(async () => {
    const map = mapRef.current;
    if (!map) return;

    try {
      const { data } = await api.post('/analytics/routes/resolve', {
        mode: routeMode,
        points: [
          { latitude: parseFloat(routeOrigin.latitude), longitude: parseFloat(routeOrigin.longitude) },
          { latitude: parseFloat(routeDestination.latitude), longitude: parseFloat(routeDestination.longitude) },
        ],
      });
      if (!data.success || !data.data?.geometry) return;

      setRouteResult(data.data);
      const geojson = {
        type: 'FeatureCollection',
        features: [{
          type: 'Feature',
          geometry: data.data.geometry,
          properties: { name: 'Custom Route', mode: routeMode, provider: data.data.engine, distance: data.data.distance, duration: data.data.duration },
        }],
      };

      setCustomRouteGeoJSON(geojson);
      upsertGeoJSONLayer(map, 'custom-route-source', [{
        id: 'custom-route-layer',
        type: 'line',
        source: 'custom-route-source',
        paint: { 'line-color': '#38bdf8', 'line-width': 5, 'line-opacity': 0.95 },
        layout: { 'line-cap': 'round', 'line-join': 'round' },
      }], geojson);

      attachRouteInteractions(map);
      drawRouteEndpointMarkers(map);

      const coordinates = data.data.geometry.coordinates || [];
      if (coordinates.length >= 2) {
        const bounds = new maplibregl.LngLatBounds();
        coordinates.forEach(([lng, lat]) => bounds.extend([lng, lat]));
        map.fitBounds(bounds, { padding: 70, duration: 1000 });
      }
    } catch (err) {
      console.warn('Route resolution failed:', err);
    }
  }, [routeMode, routeOrigin, routeDestination, upsertGeoJSONLayer, attachRouteInteractions, drawRouteEndpointMarkers]);

  const clearCustomRoute = useCallback(() => {
    const map = mapRef.current;
    if (map) {
      if (map.getLayer('custom-route-layer')) map.removeLayer('custom-route-layer');
      if (map.getSource('custom-route-source')) map.removeSource('custom-route-source');
    }
    clearRouteEndpointMarkers();
    if (routePopupRef.current) routePopupRef.current.remove();
    if (coordinatePopupRef.current) coordinatePopupRef.current.remove();
    setCustomRouteGeoJSON(null);
    setRouteResult(null);
    localStorage.removeItem('customRouteGeoJSON');
    localStorage.removeItem('customRouteResult');
  }, [clearRouteEndpointMarkers]);

  useEffect(() => {
    if (mapRef.current || !mapContainer.current) return;

    const styleOption = mapMode === 'osm' ? OSM_STYLE : mapMode === 'maptiler' ? MAPTILER_STYLE_URL : OFFLINE_STYLE;
    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: styleOption,
      center,
      zoom,
      pitch: 0,
      bearing: 0,
      projection: projectionMode,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.addControl(new maplibregl.ScaleControl(), 'bottom-left');

    map.on('load', () => {
      mapRef.current = map;
      setMapReady(true);
    });

    map.on('moveend', () => { });

    map.on('error', (e) => {
      if (mapMode === 'osm') {
        console.warn('OpenStreetMap unavailable — switching to offline mode', e.error || e);
        setOfflineMode(true);
        setStyleError(true);
        map.setStyle(OFFLINE_STYLE);
      } else {
        setOfflineMode(true);
      }
    });

    return () => {
      searchMarkerRef.current?.remove();
      searchMarkerRef.current = null;
      clearMarkers();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [mapMode]);

  useEffect(() => {
    if (mapRef.current) mapRef.current.flyTo({ center, zoom, duration: 1000 });
  }, [center, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !searchedPlace) return undefined;

    searchMarkerRef.current?.remove();
    const popup = new maplibregl.Popup({ offset: 24, closeButton: false })
      .setText(searchedPlace.label || searchedPlace.name || 'Selected place');
    searchMarkerRef.current = new maplibregl.Marker({ color: '#2563eb' })
      .setLngLat([searchedPlace.lng, searchedPlace.lat])
      .setPopup(popup)
      .addTo(map);

    return () => {
      searchMarkerRef.current?.remove();
      searchMarkerRef.current = null;
    };
  }, [searchedPlace, mapReady]);

  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    if (mapMode === 'osm') {
      setOfflineMode(false);
      setStyleError(false);
    }

    const nextStyle = mapMode === 'osm' ? OSM_STYLE : mapMode === 'maptiler' ? MAPTILER_STYLE_URL : OFFLINE_STYLE;
    map.setStyle(nextStyle);
    map.once('styledata', () => {
      if (mapDataRef.current) renderMarkers(map, mapDataRef.current);
      try {
        const stored = JSON.parse(localStorage.getItem('customRouteGeoJSON'));
        if (stored) {
          upsertGeoJSONLayer(map, 'custom-route-source', [{
            id: 'custom-route-layer',
            type: 'line',
            source: 'custom-route-source',
            paint: { 'line-color': '#38bdf8', 'line-width': 5, 'line-opacity': 0.95 },
            layout: { 'line-cap': 'round', 'line-join': 'round' },
          }], stored);
        }
      } catch (_) {}

      if (layers.routes) loadRoutes(map);
      attachRouteInteractions(map);
    });
  }, [mapMode, upsertGeoJSONLayer, layers.routes, loadRoutes, attachRouteInteractions]);

  useEffect(() => {
    if (!mapRef.current) return;
    if (typeof mapRef.current.setProjection === 'function') {
      mapRef.current.setProjection({ name: projectionMode });
    }
  }, [projectionMode]);

  useEffect(() => {
    localStorage.setItem('routeMode', routeMode);
  }, [routeMode]);

  useEffect(() => {
    localStorage.setItem('routeOrigin', JSON.stringify(routeOrigin));
  }, [routeOrigin]);

  useEffect(() => {
    localStorage.setItem('routeDestination', JSON.stringify(routeDestination));
  }, [routeDestination]);

  useEffect(() => {
    localStorage.setItem('customRouteResult', JSON.stringify(routeResult));
  }, [routeResult]);

  useEffect(() => {
    localStorage.setItem('customRouteGeoJSON', JSON.stringify(customRouteGeoJSON));
  }, [customRouteGeoJSON]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const handleMapClick = (event) => {
      const routeFeatures = map.queryRenderedFeatures(event.point, {
        layers: ['routes-layer', 'custom-route-layer'].filter((id) => map.getLayer(id)),
      });
      if (routeFeatures.length) return;

      const lng = event.lngLat.lng;
      const lat = event.lngLat.lat;
      if (coordinatePopupRef.current) coordinatePopupRef.current.remove();

      const popup = new maplibregl.Popup({ closeButton: true, closeOnClick: true, offset: 14, className: 'coordinate-marker-popup' })
        .setLngLat([lng, lat])
        .setHTML(`
          <div style="min-width:220px;font-size:12px;line-height:1.7;color:#e5eefb">
            <div style="font-weight:700;margin-bottom:5px">Map Coordinate</div>
            <div>Latitude: ${lat.toFixed(6)}</div>
            <div>Longitude: ${lng.toFixed(6)}</div>
            <button id="copy-coordinate" style="width:100%;margin-top:7px;padding:6px;border:1px solid #475569;border-radius:6px;background:#1e293b;color:#e5eefb;cursor:pointer">Copy latitude, longitude</button>
            <button id="set-origin" style="width:100%;margin-top:5px;padding:6px;border:1px solid #3b82f6;border-radius:6px;background:#1d4ed8;color:#fff;cursor:pointer">Send to Route Origin</button>
            <button id="set-destination" style="width:100%;margin-top:5px;padding:6px;border:1px solid #38bdf8;border-radius:6px;background:#0369a1;color:#fff;cursor:pointer">Send to Route Destination</button>
          </div>`)
        .addTo(map);
      coordinatePopupRef.current = popup;

      const popupElement = popup.getElement();
      popupElement?.querySelector('#copy-coordinate')?.addEventListener('click', () => {
        navigator.clipboard?.writeText(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      });
      popupElement?.querySelector('#set-origin')?.addEventListener('click', () => {
        setRouteOrigin({ latitude: lat.toFixed(6), longitude: lng.toFixed(6) });
        setRoutePlannerOpen(true);
        popup.remove();
      });
      popupElement?.querySelector('#set-destination')?.addEventListener('click', () => {
        setRouteDestination({ latitude: lat.toFixed(6), longitude: lng.toFixed(6) });
        setRoutePlannerOpen(true);
        popup.remove();
      });
    };

    map.on('click', handleMapClick);
    return () => map.off('click', handleMapClick);
  }, [mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    if (customRouteGeoJSON) {
      upsertGeoJSONLayer(map, 'custom-route-source', [{
        id: 'custom-route-layer',
        type: 'line',
        source: 'custom-route-source',
        paint: { 'line-color': '#38bdf8', 'line-width': 5, 'line-opacity': 0.95 },
        layout: { 'line-cap': 'round', 'line-join': 'round' },
      }], customRouteGeoJSON);
      attachRouteInteractions(map);
      drawRouteEndpointMarkers(map);
    }
  }, [mapReady, customRouteGeoJSON, upsertGeoJSONLayer, attachRouteInteractions, drawRouteEndpointMarkers]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    renderMarkers(mapRef.current, mapData);
  }, [mapReady, mapData, layers, activeAssetType, controlKeys, renderMarkers]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const sync = async () => {
      if (layers.heatmap) {
        if (!layersLoadedRef.current.heatmap) await loadHeatmap(map);
        setLayerVisibility(map, 'heatmap-layer', true);
      } else {
        setLayerVisibility(map, 'heatmap-layer', false);
      }

      if (layers.routes) {
        await loadRoutes(map);
        setLayerVisibility(map, 'routes-layer', true);
      } else {
        setLayerVisibility(map, 'routes-layer', false);
      }

      if (layers.geofences) {
        if (!layersLoadedRef.current.geofences) await loadGeofences(map);
        setLayerVisibility(map, 'geofences-fill', true);
        setLayerVisibility(map, 'geofences-outline', true);
      } else {
        setLayerVisibility(map, 'geofences-fill', false);
        setLayerVisibility(map, 'geofences-outline', false);
      }
    };
    sync();
  }, [layers, mapReady, routeProvider, loadHeatmap, loadRoutes, loadGeofences, setLayerVisibility]);

  const showOfflineBanner = mapMode === 'offline' || offlineMode;
  const bannerMessage = mapMode === 'offline'
    ? 'Offline mode selected — OpenStreetMap fallback is available in settings.'
    : styleError
      ? 'OpenStreetMap unavailable — using offline map style.'
      : 'OpenStreetMap mode active.';

  return (
    <div className={styles.mapWrapper}>
      <div ref={mapContainer} className={styles.map} />
      {showOfflineBanner && (
        <div className={styles.offlineBanner}>
          {bannerMessage}
        </div>
      )}
      {layers.threejs && mapReady && <ThreeOverlay map={mapRef} />}
      <div className={styles.routePlanner}>
        <button type="button" className={styles.routePlannerToggle} onClick={() => setRoutePlannerOpen((open) => !open)}>
          {routePlannerOpen ? 'Close Route Planner' : 'Route Planner'}
        </button>
        {routePlannerOpen && (
          <div className={styles.routePlannerPanel}>
            <label>
              Mode
              <select value={routeMode} onChange={(e) => setRouteMode(e.target.value)}>
                <option value="driving">Driving</option>
                <option value="walking">Walking</option>
                <option value="cycling">Cycling</option>
                <option value="motorcycle">Motorcycle/Boda-boda</option>
                <option value="aircraft">Aircraft</option>
                <option value="ship">Ship</option>
                <option value="train">Train</option>
              </select>
            </label>
            <div className={styles.routePointGrid}>
              <label>Origin Latitude<input value={routeOrigin.latitude} onChange={(e) => setRouteOrigin((point) => ({ ...point, latitude: e.target.value }))} /></label>
              <label>Origin Longitude<input value={routeOrigin.longitude} onChange={(e) => setRouteOrigin((point) => ({ ...point, longitude: e.target.value }))} /></label>
              <label>Destination Latitude<input value={routeDestination.latitude} onChange={(e) => setRouteDestination((point) => ({ ...point, latitude: e.target.value }))} /></label>
              <label>Destination Longitude<input value={routeDestination.longitude} onChange={(e) => setRouteDestination((point) => ({ ...point, longitude: e.target.value }))} /></label>
            </div>
            <div className={styles.routeActions}>
              <button type="button" className={styles.routeDrawButton} onClick={resolveAndDrawRoute}>Draw Route</button>
              {customRouteGeoJSON && (
                <button type="button" className={styles.routeClearButton} onClick={clearCustomRoute}>Clear Route</button>
              )}
            </div>
            {routeResult && (
              <div className={styles.routeResult}>
                <strong>{routeResult.engine}</strong>
                {routeResult.distance != null && ` • ${(routeResult.distance / 1000).toFixed(2)} km`}
                {routeResult.duration != null && ` • ${Math.round(routeResult.duration / 60)} min`}
                {routeResult.warning && <div>{routeResult.warning}</div>}
              </div>
            )}
          </div>
        )}
      </div>
      <MapControls
        onResetNorth={resetNorth}
        projectionMode={projectionMode}
        onToggleProjection={toggleProjectionMode}
        controlKeys={controlKeys}
        assetTypeFilters={assetTypeFilters}
        activeAssetType={activeAssetType}
        onAssetTypeFilter={setActiveAssetType}
      />
      <MapLegend />
    </div>
  );
}