const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const adminController = require('../controllers/adminController');
const { authenticate } = require('../middlewares/auth');

router.get('/heatmap', authenticate, adminController.getHeatmapGeoJSON);
router.get('/routes', authenticate, adminController.getRoutesGeoJSON);
router.get('/geofences', authenticate, adminController.getGeofencesGeoJSON);
router.get('/kpis', authenticate, analyticsController.getKPIs);
router.get('/severity', authenticate, analyticsController.getSeverityDistribution);
router.get('/event-types', authenticate, analyticsController.getEventTypes);
router.get('/threats', authenticate, analyticsController.getThreatAnalytics);
router.get('/fraud', authenticate, analyticsController.getFraudAnalytics);
router.get('/time-series', authenticate, analyticsController.getTimeSeries);
router.get('/search', authenticate, analyticsController.search);
router.get('/map-data', authenticate, analyticsController.getMapData);
router.post('/routes/resolve', authenticate, analyticsController.resolveRoute);
router.get('/routing-provider', authenticate, analyticsController.getRoutingProvider);
router.put('/routing-provider', authenticate, analyticsController.setRoutingProvider);

module.exports = router;
