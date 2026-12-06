const { success, error } = require('../utils/response');
const analyticsService = require('../services/analyticsService');
const geospatialService = require('../services/geospatialService');
const { Event, Asset, Device, Location, District, City, Region, Country } = require('../models');
const { buildFeatureCollection } = require('../services/geojsonService');
const { calculateRoute, getRoutingProvider } = require('../services/routingService');
const axios = require('axios');
const db = require('../models');

exports.getKPIs = async (req, res) => {
  try {
    const kpis = await analyticsService.getDashboardKPIs(req.query);
    return success(res, kpis);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getSeverityDistribution = async (req, res) => {
  try {
    const data = await analyticsService.getSeverityDistribution(req.query);
    return success(res, data);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getEventTypes = async (req, res) => {
  try {
    const data = await analyticsService.getEventTypeDistribution(req.query);
    return success(res, data);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getThreatAnalytics = async (req, res) => {
  try {
    const data = await analyticsService.getThreatAnalytics();
    return success(res, data);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getFraudAnalytics = async (req, res) => {
  try {
    const data = await analyticsService.getFraudAnalytics();
    return success(res, data);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getTimeSeries = async (req, res) => {
  try {
    const days = parseInt(req.query.days || '7');
    const data = await analyticsService.getTimeSeries(days);
    return success(res, data);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.search = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return error(res, 'Search query required', 400);
    const results = await geospatialService.globalSearch(q);
    return success(res, results);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getMapData = async (req, res) => {
  try {
    const where = analyticsService.buildWhere(req.query);
    const locationInclude = {
      model: Location,
      include: [{
        model: District,
        include: [{
          model: City,
          include: [{ model: Region, include: [{ model: Country }] }],
        }],
      }, {
        model: City,
        include: [{ model: Region, include: [{ model: Country }] }],
      }],
    };
    const [events, assets, devices] = await Promise.all([
      Event.findAll({ where, limit: 5000, include: [locationInclude] }),
      Asset.findAll({ limit: 5000, include: [locationInclude] }),
      Device.findAll({ limit: 5000, include: [locationInclude] }),
    ]);

    return success(res, {
      events: buildFeatureCollection(events, 'event'),
      assets: buildFeatureCollection(assets, 'asset'),
      devices: buildFeatureCollection(devices, 'device'),
    });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.resolveRoute = async (req, res) => {
  try {
    const points = Array.isArray(req.body?.points) ? req.body.points : [];
    const mode = req.body?.mode || req.query?.mode || 'driving';
    const result = await calculateRoute(points, mode);
    return success(res, result);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getRoutingProvider = async (req, res) => {
  try {
    const provider = await getRoutingProvider();
    const valhallaUrl = process.env.VALHALLA_URL || 'http://localhost:8002';
    const osrmUrl = process.env.OSRM_URL || 'http://localhost:5001';
    const osrmFootUrl = process.env.OSRM_FOOT_URL || 'http://localhost:5002';
    const osrmBicycleUrl = process.env.OSRM_BICYCLE_URL || 'http://localhost:5003';

    const check = async (url) => {
      try {
        await axios.get(url, { timeout: 1500, validateStatus: () => true });
        return true;
      } catch (_) { return false; }
    };

    const [valhallaAvailable, osrmAvailable, osrmFootAvailable, osrmBicycleAvailable] = await Promise.all([
      check(valhallaUrl),
      check(`${osrmUrl}/route/v1/driving/39.2083,-6.7924;39.2084,-6.7925?overview=false`),
      check(`${osrmFootUrl}/route/v1/driving/39.2083,-6.7924;39.2084,-6.7925?overview=false`),
      check(`${osrmBicycleUrl}/route/v1/driving/39.2083,-6.7924;39.2084,-6.7925?overview=false`),
    ]);

    return success(res, { provider, valhallaAvailable, osrmAvailable, osrmFootAvailable, osrmBicycleAvailable, valhallaUrl, osrmUrl, osrmFootUrl, osrmBicycleUrl });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.setRoutingProvider = async (req, res) => {
  try {
    const provider = req.body?.provider;
    if (!['valhalla', 'osrm'].includes(provider)) return error(res, 'Provider must be valhalla or osrm', 400);

    const [setting] = await db.Setting.findOrCreate({
      where: { key: 'routingProvider' },
      defaults: { key: 'routingProvider', value: provider, description: 'Selected map route drawing provider' },
    });
    await setting.update({ value: provider, description: 'Selected map route drawing provider' });
    return success(res, { provider });
  } catch (err) {
    return error(res, err.message, 500);
  }
};
