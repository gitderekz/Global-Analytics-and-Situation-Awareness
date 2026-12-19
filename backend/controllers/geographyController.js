const { Continent, Country, Region, City, District } = require('../models');
const { success, error } = require('../utils/response');
const axios = require('axios');

exports.searchPlaces = async (req, res) => {
  const query = String(req.query.q || '').trim();
  if (query.length < 2) return error(res, 'Search query must contain at least 2 characters', 400);
  if (query.length > 200) return error(res, 'Search query is too long', 400);

  const apiKey = process.env.MAPTILER_API_KEY;
  if (!apiKey || apiKey === 'your_api_key_here') {
    return success(res, { places: [], available: false, message: 'Place geocoding is not configured. Configure MAPTILER_API_KEY on the backend.' });
  }

  try {
    const response = await axios.get(`https://api.maptiler.com/geocoding/${encodeURIComponent(query)}.json`, {
      params: { key: apiKey, limit: 6, language: 'en' },
      timeout: 5000,
    });
    const places = (response.data.features || []).map((feature, index) => {
      const coordinates = feature.center || feature.geometry?.coordinates;
      if (!Array.isArray(coordinates) || coordinates.length < 2) return null;
      const [longitude, latitude] = coordinates.map(Number);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
      return {
        id: feature.id || `${feature.text || query}-${index}`,
        type: 'place',
        name: feature.text || feature.place_name || query,
        label: feature.place_name || feature.text || query,
        placeType: Array.isArray(feature.place_type) ? feature.place_type[0] : 'place',
        lat: latitude,
        lng: longitude,
      };
    }).filter(Boolean);
    return success(res, { places, available: true });
  } catch (err) {
    return error(res, 'Place search provider is temporarily unavailable', 502);
  }
};

exports.getContinents = async (req, res) => {
  try {
    const continents = await Continent.findAll({ order: [['name', 'ASC']] });
    return success(res, continents);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getCountries = async (req, res) => {
  try {
    const where = {};
    if (req.query.continentId) where.continentId = req.query.continentId;
    const countries = await Country.findAll({ where, order: [['name', 'ASC']] });
    return success(res, countries);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getRegions = async (req, res) => {
  try {
    const where = {};
    if (req.query.countryId) where.countryId = req.query.countryId;
    const regions = await Region.findAll({ where, order: [['name', 'ASC']] });
    return success(res, regions);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getCities = async (req, res) => {
  try {
    const where = {};
    if (req.query.regionId) where.regionId = req.query.regionId;
    const cities = await City.findAll({ where, order: [['name', 'ASC']] });
    return success(res, cities);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getDistricts = async (req, res) => {
  try {
    const where = {};
    if (req.query.cityId) where.cityId = req.query.cityId;
    const districts = await District.findAll({ where, order: [['name', 'ASC']] });
    return success(res, districts);
  } catch (err) {
    return error(res, err.message, 500);
  }
};
