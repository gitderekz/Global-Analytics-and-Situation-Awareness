const axios = require('axios');
const db = require('../models');

const getRoutingProvider = async () => {
  try {
    const setting = await db.Setting.findOne({ where: { key: 'routingProvider' } });
    return setting?.value === 'osrm' ? 'osrm' : 'valhalla';
  } catch (_) {
    return String(process.env.ROUTING_ENGINE || 'valhalla').toLowerCase() === 'osrm' ? 'osrm' : 'valhalla';
  }
};

const normalizeMode = (mode) => {
  const value = String(mode || 'driving').toLowerCase();
  if (['walk', 'walking', 'pedestrian', 'foot'].includes(value)) return 'walking';
  if (['bike', 'bicycle', 'cycling'].includes(value)) return 'cycling';
  if (['motorcycle', 'motorbike', 'boda-boda', 'boda'].includes(value)) return 'motorcycle';
  if (['plane', 'aeroplane', 'aircraft', 'flight'].includes(value)) return 'aircraft';
  if (['boat', 'ship', 'maritime', 'ferry'].includes(value)) return 'ship';
  if (['train', 'rail', 'mgr', 'sgr'].includes(value)) return 'train';
  return 'driving';
};

const decodePolyline = (encoded, precision = 6) => {
  if (!encoded || typeof encoded !== 'string') return [];
  const factor = 10 ** precision;
  let index = 0;
  let lat = 0;
  let lng = 0;
  const coordinates = [];

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let byte;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : (result >> 1);

    result = 0;
    shift = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lng += (result & 1) ? ~(result >> 1) : (result >> 1);

    coordinates.push([lng / factor, lat / factor]);
  }
  return coordinates;
};

const fallbackLine = (points) => {
  const coordinates = points.map((point) => [
    parseFloat(point.longitude),
    parseFloat(point.latitude),
  ]);
  return {
    geometry: { type: 'LineString', coordinates },
    distance: null,
    duration: null,
    instructions: [],
    engine: 'fallback',
    warning: 'Road routing engine unavailable; straight fallback rendered.',
  };
};

const haversineDistance = (start, end) => {
  const toRad = (value) => value * Math.PI / 180;
  const lat1 = toRad(start[1]);
  const lat2 = toRad(end[1]);
  const deltaLat = lat2 - lat1;
  const deltaLng = toRad(end[0] - start[0]);
  const a = Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const interpolateGreatCircle = (start, end, segments = 96) => {
  const toRad = (value) => value * Math.PI / 180;
  const toDeg = (value) => value * 180 / Math.PI;
  const lat1 = toRad(start[1]);
  const lon1 = toRad(start[0]);
  const lat2 = toRad(end[1]);
  const lon2 = toRad(end[0]);
  const delta = 2 * Math.asin(Math.sqrt(
    Math.sin((lat2 - lat1) / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2
  )) || 0;

  if (delta === 0) return [start];

  const coordinates = [];
  for (let i = 0; i <= segments; i++) {
    const f = i / segments;
    const a = Math.sin((1 - f) * delta) / Math.sin(delta);
    const b = Math.sin(f * delta) / Math.sin(delta);
    const x = a * Math.cos(lat1) * Math.cos(lon1) + b * Math.cos(lat2) * Math.cos(lon2);
    const y = a * Math.cos(lat1) * Math.sin(lon1) + b * Math.cos(lat2) * Math.sin(lon2);
    const z = a * Math.sin(lat1) + b * Math.sin(lat2);
    coordinates.push([toDeg(Math.atan2(y, x)), toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)))]);
  }
  return coordinates;
};

const routeSpecialMode = (points, mode) => {
  const coordinates = points.map((point) => [parseFloat(point.longitude), parseFloat(point.latitude)]);
  if (coordinates.length < 2) return fallbackLine(points);

  if (mode === 'aircraft') {
    const geometry = [];
    for (let i = 0; i < coordinates.length - 1; i++) {
      const segment = interpolateGreatCircle(coordinates[i], coordinates[i + 1]);
      if (i > 0) segment.shift();
      geometry.push(...segment);
    }
    const distance = coordinates.slice(1).reduce((sum, point, index) => sum + haversineDistance(coordinates[index], point), 0);
    return { geometry: { type: 'LineString', coordinates: geometry }, distance, duration: null, instructions: [], engine: 'great-circle', mode };
  }

  if (mode === 'ship') {
    return { geometry: { type: 'LineString', coordinates }, distance: coordinates.slice(1).reduce((sum, point, index) => sum + haversineDistance(coordinates[index], point), 0), duration: null, instructions: [], engine: 'waypoint', mode, warning: 'Ship route uses stored maritime waypoints; coastlines are not graph-routed.' };
  }

  if (mode === 'train') {
    return { geometry: { type: 'LineString', coordinates }, distance: coordinates.slice(1).reduce((sum, point, index) => sum + haversineDistance(coordinates[index], point), 0), duration: null, instructions: [], engine: 'waypoint', mode, warning: 'Train route uses stored rail waypoints until a local railway graph is configured.' };
  }

  return null;
};

const routeWithOSRM = async (points, mode) => {
  const osrmBaseByMode = {
    driving: process.env.OSRM_URL || 'http://localhost:5001',
    walking: process.env.OSRM_FOOT_URL || 'http://localhost:5002',
    cycling: process.env.OSRM_BICYCLE_URL || 'http://localhost:5003',
    motorcycle: process.env.OSRM_URL || 'http://localhost:5001',
  };
  const osrmBase = osrmBaseByMode[mode];
  const profile = 'driving';
  if (!profile) return null;
  const coordinates = points.map((point) => `${point.longitude},${point.latitude}`).join(';');
  const url = `${osrmBase}/route/v1/${profile}/${coordinates}`;
  const response = await axios.get(url, { params: { overview: 'full', geometries: 'geojson', steps: 'true', alternatives: 'false' }, timeout: 5000 });
  if (response.data.code !== 'Ok' || !response.data.routes?.length) throw new Error(response.data.message || 'OSRM returned no route');
  const route = response.data.routes[0];
  const instructions = (route.legs || []).flatMap((leg) => leg.steps || []).map((step) => ({
    text: step.name ? `${step.maneuver?.type || 'Continue'} ${step.maneuver?.modifier || ''} on ${step.name}` : `${step.maneuver?.type || 'Continue'} ${step.maneuver?.modifier || ''}`.trim(),
    distance: step.distance,
    duration: step.duration,
  }));
  return { geometry: route.geometry, distance: route.distance, duration: route.duration, instructions, engine: 'osrm', mode };
};

const routeWithValhalla = async (points, mode) => {
  const valhallaBase = process.env.VALHALLA_URL || 'http://localhost:8002';
  const costing = { driving: 'auto', walking: 'pedestrian', cycling: 'bicycle', motorcycle: 'motor_scooter', train: 'multimodal' }[mode];
  if (!costing) return null;
  const response = await axios.post(`${valhallaBase}/route`, {
    locations: points.map((point) => ({ lon: parseFloat(point.longitude), lat: parseFloat(point.latitude) })),
    costing,
    costing_options: mode === 'motorcycle' ? { motor_scooter: { use_primary: 0.5, use_hills: 0.5 } } : undefined,
    units: 'kilometers',
    language: 'en-US',
  }, { timeout: 8000 });
  const route = response.data.trip?.legs?.[0];
  if (!route) throw new Error('Valhalla returned no route');
  const shape = response.data.trip?.legs?.flatMap((leg) => leg.shape ? decodePolyline(leg.shape, 6) : []) || [];
  const maneuvers = response.data.trip?.legs?.flatMap((leg) => leg.maneuvers || []) || [];
  return {
    geometry: shape.length ? { type: 'LineString', coordinates: shape } : null,
    distance: response.data.trip.summary?.length ? response.data.trip.summary.length * 1000 : null,
    duration: response.data.trip.summary?.time ? response.data.trip.summary.time : null,
    instructions: maneuvers.map((maneuver) => ({ text: maneuver.instruction, distance: maneuver.length ? maneuver.length * 1000 : null, duration: maneuver.time })),
    engine: 'valhalla',
    mode,
  };
};

const calculateRoute = async (points, requestedMode = 'driving') => {
  const mode = normalizeMode(requestedMode);
  const validPoints = (points || []).filter((point) => Number.isFinite(parseFloat(point.latitude)) && Number.isFinite(parseFloat(point.longitude)));
  if (validPoints.length < 2) return fallbackLine(validPoints);

  const special = routeSpecialMode(validPoints, mode);
  if (special) return special;

  const engine = await getRoutingProvider();
  try {
    if (engine === 'osrm') return await routeWithOSRM(validPoints, mode);
    return await routeWithValhalla(validPoints, mode);
  } catch (engineError) {
    try {
      const alternate = engine === 'osrm' ? await routeWithValhalla(validPoints, mode) : await routeWithOSRM(validPoints, mode);
      if (alternate) return alternate;
    } catch (_) {}
    const fallback = fallbackLine(validPoints);
    fallback.warning = `Routing engine unavailable (${engineError.message}); straight fallback rendered.`;
    return fallback;
  }
};

module.exports = { calculateRoute, normalizeMode, interpolateGreatCircle, getRoutingProvider };
