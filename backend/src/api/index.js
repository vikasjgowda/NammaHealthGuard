const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeResource } = require('../middleware/auth');

// Import route modules
const wardRoutes = require('./wards');
const weatherRoutes = require('./weather');
const predictionRoutes = require('./predictions');

// Protected API routes (require authentication)
router.use('/wards', authenticateToken, authorizeResource('wards', 'read'), wardRoutes);
router.use('/weather', authenticateToken, authorizeResource('weather', 'read'), weatherRoutes);
router.use('/predictions', authenticateToken, predictionRoutes);

// API info endpoint
router.get('/', (req, res) => {
  res.json({
    message: 'NammaHealthGuard API',
    version: '1.0.0',
    authentication: 'Required for all endpoints except /api/auth/*',
    endpoints: {
      auth: '/api/auth',
      wards: '/api/wards (protected)',
      weather: '/api/weather (protected)',
      predictions: '/api/predictions (protected)'
    }
  });
});

module.exports = router;
