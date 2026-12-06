const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/auth');
const { createCrudRouter } = require('../utils/crudFactory');
const adminController = require('../controllers/adminController');
const db = require('../models');
const { ensureLocation } = require('../services/locationService');

const adminOnly = ['Super Admin', 'Admin'];

const withLocationHooks = (options = {}, keepGeoFields = false) => {
  const prepare = async (data, existingLocationId = null) => {
    const payload = { ...data };
    const locationId = await ensureLocation(payload, existingLocationId);
    if (locationId) payload.locationId = locationId;
    delete payload.districtId;
    delete payload.address;
    if (!keepGeoFields) {
      delete payload.latitude;
      delete payload.longitude;
    }
    return payload;
  };

  return {
    ...options,
    beforeCreate: async (data) => prepare(data),
    beforeUpdate: async (data, req, item) => prepare(data, item.locationId),
  };
};

router.get('/schema', authenticate, adminController.getSchema);
router.get('/heatmap/geojson', authenticate, adminController.getHeatmapGeoJSON);
router.get('/routes/geojson', authenticate, adminController.getRoutesGeoJSON);
router.get('/geofences/geojson', authenticate, adminController.getGeofencesGeoJSON);
router.get('/geofence-points/by-geofence/:id', authenticate, adminController.getGeofencePoints);
router.post('/demo/seed', authenticate, authorize('Super Admin', 'Admin'), adminController.seedDemoData);

router.use('/users', (() => {
  const r = express.Router();
  const c = adminController.users;
  r.get('/', authenticate, authorize(...adminOnly), c.getAll);
  r.get('/:id', authenticate, authorize(...adminOnly), c.getById);
  r.post('/', authenticate, authorize('Super Admin'), c.create);
  r.put('/:id', authenticate, authorize('Super Admin', 'Admin'), c.update);
  r.delete('/:id', authenticate, authorize('Super Admin'), c.remove);
  return r;
})());

router.use('/alerts', createCrudRouter(db.Alert, withLocationHooks({ searchFields: ['title'], include: [{ model: db.Event }, { model: db.Location, include: [{ model: db.District }] }] })));
router.use('/threats', createCrudRouter(db.Threat, withLocationHooks({ searchFields: ['threatType', 'country'], include: [{ model: db.Location, include: [{ model: db.District }] }] })));
router.use('/transactions', createCrudRouter(db.Transaction, withLocationHooks({ searchFields: ['transactionId'], include: [{ model: db.Location, include: [{ model: db.District }] }] }, true)));
router.use('/geofences', createCrudRouter(db.Geofence, withLocationHooks({ searchFields: ['name'], include: [{ model: db.Location, include: [{ model: db.District }] }] })));
router.use('/routes', createCrudRouter(db.Route, { include: [{ model: db.RoutePoint }] }));
router.use('/continents', createCrudRouter(db.Continent, { searchFields: ['name'], order: [['name', 'ASC']] }));
router.use('/countries', createCrudRouter(db.Country, { searchFields: ['name'], order: [['name', 'ASC']] }));
router.use('/regions', createCrudRouter(db.Region, { searchFields: ['name'], order: [['name', 'ASC']] }));
router.use('/cities', createCrudRouter(db.City, { searchFields: ['name'], order: [['name', 'ASC']] }));
router.use('/districts', createCrudRouter(db.District, { searchFields: ['name'] }));
router.use('/locations', createCrudRouter(db.Location));
router.use('/settings', createCrudRouter(db.Setting, { searchFields: ['key'] }));
router.use('/notifications', createCrudRouter(db.Notification, { searchFields: ['title'] }));
router.use('/sensor-readings', createCrudRouter(db.SensorReading, { order: [['timestamp', 'DESC']] }));
router.use('/roles', createCrudRouter(db.Role, { adminRoles: ['Super Admin'], searchFields: ['name'] }));
router.use('/geofence-points', createCrudRouter(db.GeofencePoint));
router.use('/route-points', createCrudRouter(db.RoutePoint));

module.exports = router;
