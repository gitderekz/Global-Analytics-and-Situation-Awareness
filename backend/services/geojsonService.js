// const severityColor = {
//   Info: '#3b82f6',
//   Low: '#22c55e',
//   Medium: '#eab308',
//   High: '#f97316',
//   Critical: '#ef4444',
// };

// const statusColor = {
//   active: '#22c55e',
//   online: '#22c55e',
//   inactive: '#6b7280',
//   offline: '#6b7280',
//   maintenance: '#eab308',
//   error: '#ef4444',
// };

// const toFeature = (item, type) => {
//   const lat = parseFloat(item.latitude);
//   const lng = parseFloat(item.longitude);
//   if (isNaN(lat) || isNaN(lng)) return null;

//   return {
//     type: 'Feature',
//     geometry: { type: 'Point', coordinates: [lng, lat] },
//     properties: {
//       id: item.id,
//       type,
//       name: item.title || item.name || item.deviceId,
//       status: item.status,
//       severity: item.severity,
//       eventType: item.eventType,
//       assetType: item.assetType,
//       deviceType: item.deviceType,
//       city: item.city || '',
//       country: item.country || '',
//       latitude: lat,
//       longitude: lng,
//       color: severityColor[item.severity] || statusColor[item.status] || '#3b82f6',
//       metadata: item.metadata || {},
//       timestamp: item.createdAt || item.lastSeen || item.timestamp,
//     },
//   };
// };

// const buildFeatureCollection = (items, type) => ({
//   type: 'FeatureCollection',
//   features: items.map((item) => toFeature(item, type)).filter(Boolean),
// });

// const buildLineString = (points, properties = {}) => ({
//   type: 'Feature',
//   geometry: {
//     type: 'LineString',
//     coordinates: points.map((p) => [parseFloat(p.longitude), parseFloat(p.latitude)]),
//   },
//   properties,
// });

// const buildPolygon = (points, properties = {}) => ({
//   type: 'Feature',
//   geometry: {
//     type: 'Polygon',
//     coordinates: [[...points.map((p) => [parseFloat(p.longitude), parseFloat(p.latitude)]), [parseFloat(points[0].longitude), parseFloat(points[0].latitude)]]],
//   },
//   properties,
// });

// module.exports = {
//   toFeature,
//   buildFeatureCollection,
//   buildLineString,
//   buildPolygon,
//   severityColor,
//   statusColor,
// };



const severityColor = {
  Info: '#3b82f6',
  Low: '#22c55e',
  Medium: '#eab308',
  High: '#f97316',
  Critical: '#ef4444',
};

const statusColor = {
  active: '#22c55e',
  online: '#22c55e',
  inactive: '#6b7280',
  offline: '#6b7280',
  maintenance: '#eab308',
  error: '#ef4444',
};

/**
 * Strictly converts a coordinate to a number.
 */
const toNumber = (value) => {
  if (
    value === null ||
    value === undefined ||
    typeof value === 'boolean' ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
};

/**
 * Validates latitude.
 * Valid range: -90 to 90.
 */
const isValidLatitude = (lat) => {
  return Number.isFinite(lat) && lat >= -90 && lat <= 90;
};

/**
 * Validates longitude.
 * Valid range: -180 to 180.
 */
const isValidLongitude = (lng) => {
  return Number.isFinite(lng) && lng >= -180 && lng <= 180;
};

/**
 * Normalizes coordinates into GeoJSON order:
 * [longitude, latitude]
 */
const normalizeCoordinates = (latitude, longitude) => {
  const lat = toNumber(latitude);
  const lng = toNumber(longitude);

  if (lat === null || lng === null) {
    throw new Error('Latitude and longitude must be valid numbers.');
  }

  if (!isValidLatitude(lat)) {
    throw new Error(`Invalid latitude: ${lat}. Expected -90 to 90.`);
  }

  if (!isValidLongitude(lng)) {
    throw new Error(`Invalid longitude: ${lng}. Expected -180 to 180.`);
  }

  return [lng, lat];
};

/**
 * Converts an individual item into a GeoJSON Point Feature.
 */
const toFeature = (item, type) => {
  const location = item.Location || null;
  const district = location?.District || null;
  const city = district?.City || location?.City || null;
  const region = city?.Region || location?.Region || null;
  const country = region?.Country || location?.Country || null;

  const lat = parseFloat(item.latitude ?? location?.latitude ?? district?.latitude ?? city?.latitude);
  const lng = parseFloat(item.longitude ?? location?.longitude ?? district?.longitude ?? city?.longitude);
  if (isNaN(lat) || isNaN(lng)) return null;

  return {
    type: 'Feature',

    geometry: {
      type: 'Point',
      coordinates: [lng, lat],
    },

    properties: {
      id: item.id,
      type,
      name: item.title || item.name || item.deviceId || 'Unnamed',
      status: item.status,
      severity: item.severity,
      eventType: item.eventType,
      assetType: item.assetType,
      deviceType: item.deviceType,

      // Derived from Location hierarchy.
      district: district?.name || item.district || '',
      city: item.city || city?.name || '',
      region: item.region || region?.name || '',
      country: item.country || country?.name || '',
      address: location?.address || item.address || '',

      // Keep application properties in their conventional order.
      latitude: lat,
      longitude: lng,

      color:
        severityColor[item.severity] ||
        statusColor[item.status] ||
        '#3b82f6',

      metadata: item.metadata || {},
      speed: item.speed,
      heading: item.heading,
      altitude: item.altitude,
      timestamp: item.createdAt || item.lastSeen || item.timestamp,
    },
  };
};

/**
 * Builds a GeoJSON FeatureCollection.
 */
const buildFeatureCollection = (items = [], type) => {
  return {
    type: 'FeatureCollection',

    features: items
      .map((item) => toFeature(item, type))
      .filter(Boolean),
  };
};

/**
 * Builds a valid GeoJSON LineString.
 *
 * A LineString requires at least two positions.
 */
const buildLineString = (points = [], properties = {}) => {
  if (!Array.isArray(points) || points.length < 2) {
    throw new Error(
      'A LineString requires at least two coordinate points.'
    );
  }

  const coordinates = points.map((point) =>
    normalizeCoordinates(point.latitude, point.longitude)
  );

  return {
    type: 'Feature',

    geometry: {
      type: 'LineString',
      coordinates,
    },

    properties,
  };
};

/**
 * Builds a valid GeoJSON Polygon.
 *
 * Automatically closes the polygon ring.
 */
const buildPolygon = (points = [], properties = {}) => {
  if (!Array.isArray(points) || points.length < 3) {
    throw new Error(
      'A Polygon requires at least three coordinate points.'
    );
  }

  const coordinates = points.map((point) =>
    normalizeCoordinates(point.latitude, point.longitude)
  );

  // Check for at least three distinct vertices.
  const uniqueCoordinates = new Set(
    coordinates.map(([lng, lat]) => `${lng},${lat}`)
  );

  if (uniqueCoordinates.size < 3) {
    throw new Error(
      'A Polygon requires at least three distinct coordinate points.'
    );
  }

  const first = coordinates[0];
  const last = coordinates[coordinates.length - 1];

  // Close the polygon ring only when necessary.
  if (first[0] !== last[0] || first[1] !== last[1]) {
    coordinates.push([...first]);
  }

  return {
    type: 'Feature',

    geometry: {
      type: 'Polygon',
      coordinates: [coordinates],
    },

    properties,
  };
};

module.exports = {
  toFeature,
  buildFeatureCollection,
  buildLineString,
  buildPolygon,
  normalizeCoordinates,
  isValidLatitude,
  isValidLongitude,
  severityColor,
  statusColor,
};
