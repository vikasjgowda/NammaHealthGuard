const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Initialize database
const dbService = require('./services/databaseService');

// Initialize authentication service (will be used by middleware)
const authService = require('./services/authService');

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

    }
  });
});

// API routes
app.use('/api', require('./api'));

// Authentication routes (public)
app.use('/api/auth', require('./api/auth'));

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

    ],
    timestamp: new Date().toISOString()
  });
});

// Initialize database and start server
async function startServer() {
  try {
    console.log('🔄 Initializing database...');
    await dbService.initialize();

    // Schedule cleanup of expired sessions and cache
    setInterval(async () => {
      try {
        await authService.cleanupExpiredSessions();
        await dbService.cleanupExpiredCache();
      } catch (error) {
        console.warn('Cleanup error:', error.message);
      }
    }, 30 * 60 * 1000); // Run every 30 minutes

    // Start the server
    app.listen(PORT, () => {
      console.log(`🚀 NammaHealthGuard Backend API server running on port ${PORT}`);
      console.log(`📊 Health check available at: http://localhost:${PORT}/health`);
      console.log(`📋 API documentation available at: http://localhost:${PORT}/api`);
      console.log('');
      console.log('Available endpoints:');
      console.log('• GET  /health - Server health check');
      console.log('• GET  /api - API information');
      console.log('• POST /api/auth/login - User login');
      console.log('• POST /api/auth/register - User registration');
      console.log('• POST /api/predictions/generate - Generate predictions');
      console.log('• GET  /api/predictions/latest - Get latest predictions');
      console.log('• GET  /api/predictions/risk-zones - Get high-risk zones');
      console.log('• GET  /api/wards - Get ward information');
      console.log('• GET  /api/weather/current - Get current weather');
      console.log('');
      console.log('🔐 Authentication enabled - Login required for protected endpoints');
      console.log('');
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Received SIGINT, shutting down gracefully...');
  try {
    await dbService.close();
    console.log('✅ Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM, shutting down gracefully...');
  try {
    await dbService.close();
    console.log('✅ Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

// Start the server
startServer();

module.exports = app;
