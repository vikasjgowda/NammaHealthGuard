const express = require('express');
const router = express.Router();

// Import route modules
const wardRoutes = require('./wards');
const weatherRoutes = require('./weather');
const hospitalRoutes = require('./hospital-admissions');
const predictionRoutes = require('./predictions');

// API routes
router.use('/wards', wardRoutes);
router.use('/weather', weatherRoutes);
router.use('/hospital-admissions', hospitalRoutes);
router.use('/predictions', predictionRoutes);

// API info endpoint
router.get('/', (req, res) => {
  res.json({
    message: 'NammaHealthGuard API',
    version: '1.0.0',
    endpoints: {
      wards: '/api/wards',
      weather: '/api/weather',
      hospitalAdmissions: '/api/hospital-admissions',
      predictions: '/api/predictions'
    }
  });
});

module.exports = router;
