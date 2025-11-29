const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'NammaHealthGuard Backend API',
    version: '1.0.0',
    endpoints: {
      health: 'GET /health',
      api: 'GET /api',
      predictions: 'GET|POST /api/predictions/*',
      wards: 'GET /api/wards/*',
      weather: 'GET /api/weather/*',
      hospitalAdmissions: 'GET|POST /api/hospital-admissions/*'
    }
  });
});

// API routes
app.use('/api', require('./api'));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({
    success: false,
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
    available_routes: [
      'GET /health',
      'GET /api',
      'GET|POST /api/predictions/*',
      'GET /api/wards/*',
      'GET /api/weather/*',
      'GET|POST /api/hospital-admissions/*'
    ],
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 NammaHealthGuard Backend API server running on port ${PORT}`);
  console.log(`📊 Health check available at: http://localhost:${PORT}/health`);
  console.log(`📋 API documentation available at: http://localhost:${PORT}/api`);
  console.log('');
  console.log('Available endpoints:');
  console.log('• GET  /health - Server health check');
  console.log('• GET  /api - API information');
  console.log('• POST /api/predictions/generate - Generate predictions');
  console.log('• GET  /api/predictions/latest - Get latest predictions');
  console.log('• GET  /api/predictions/risk-zones - Get high-risk zones');
  console.log('• GET  /api/wards - Get ward information');
  console.log('• GET  /api/weather/current - Get current weather');
  console.log('• GET  /api/hospital-admissions - Get admission data');
  console.log('');
});

module.exports = app;
