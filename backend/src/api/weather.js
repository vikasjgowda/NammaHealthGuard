const express = require('express');
const router = express.Router();
const weatherService = require('../services/weatherService');

/**
 * @swagger
 * /api/weather/current:
 *   get:
 *     summary: Get current weather data
 *     description: Retrieve current weather conditions for Bengaluru
 *     tags: [Weather]
 *     responses:
 *       200:
 *         description: Current weather data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/WeatherData'
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/current', async (req, res) => {
    try {
        const weatherData = await weatherService.getCurrentWeather();

        res.json({
            success: true,
            data: weatherData,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Error retrieving current weather:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve current weather',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @swagger
 * /api/weather/forecast:
 *   get:
 *     summary: Get weather forecast
 *     description: Retrieve 5-day weather forecast for Bengaluru
 *     tags: [Weather]
 *     responses:
 *       200:
 *         description: Weather forecast retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/WeatherForecast'
 *                 metadata:
 *                   type: object
 *                   properties:
 *                     forecast_days:
 *                       type: integer
 *                     data_points:
 *                       type: integer
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/forecast', async (req, res) => {
    try {
        const forecastData = await weatherService.getWeatherForecast();

        res.json({
            success: true,
            data: forecastData,
            metadata: {
                forecast_days: 5,
                data_points: forecastData.length
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Error retrieving weather forecast:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve weather forecast',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @swagger
 * /api/weather/historical:
 *   get:
 *     summary: Get historical weather data
 *     description: Retrieve historical weather data for a specified date range
 *     tags: [Weather]
 *     parameters:
 *       - in: query
 *         name: start_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date for historical data (YYYY-MM-DD)
 *       - in: query
 *         name: end_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: End date for historical data (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Historical weather data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/WeatherData'
 *                 metadata:
 *                   type: object
 *                   properties:
 *                     date_range:
 *                       type: object
 *                       properties:
 *                         start:
 *                           type: string
 *                           format: date
 *                         end:
 *                           type: string
 *                           format: date
 *                         days:
 *                           type: integer
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Invalid date parameters
 */
router.get('/historical', async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        if (!start_date || !end_date) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameters',
                message: 'Both start_date and end_date are required',
                timestamp: new Date().toISOString()
            });
        }

        const startDate = new Date(start_date);
        const endDate = new Date(end_date);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            return res.status(400).json({
                success: false,
                error: 'Invalid date format',
                message: 'Dates must be in YYYY-MM-DD format',
                timestamp: new Date().toISOString()
            });
        }

        if (startDate > endDate) {
            return res.status(400).json({
                success: false,
                error: 'Invalid date range',
                message: 'start_date cannot be after end_date',
                timestamp: new Date().toISOString()
            });
        }

        const historicalData = await weatherService.getHistoricalWeather(startDate, endDate);

        res.json({
            success: true,
            data: historicalData,
            metadata: {
                date_range: {
                    start: start_date,
                    end: end_date,
                    days: historicalData.length
                }
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Error retrieving historical weather:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve historical weather',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

module.exports = router;
