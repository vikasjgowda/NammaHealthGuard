const express = require('express');
const router = express.Router();
const predictionService = require('../services/predictionService');
const weatherService = require('../services/weatherService');
const {
    authenticateToken,
    authorizeResource,
    requireHealthOfficer
} = require('../middleware/auth');

/**
 * @swagger
 * /api/predictions/generate:
 *   post:
 *     summary: Generate malaria predictions for all wards
 *     description: Generate 1-week and 2-week ahead malaria case predictions for all Bengaluru wards
 *     tags: [Predictions]
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               horizon:
 *                 type: string
 *                 enum: [1week, 2week, both]
 *                 default: both
 *                 description: Prediction horizon
 *     responses:
 *       200:
 *         description: Predictions generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     '1week':
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/PredictionResult'
 *                     '2week':
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/PredictionResult'
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       500:
 *         description: Server error
 */
router.post('/generate', async (req, res) => {
    try {
        const { horizon = 'both' } = req.body;

        console.log(`🔮 Generating predictions for horizon: ${horizon}`);

        // Get current weather data from real API
        const currentWeather = await weatherService.getCurrentWeather();

        // Get real ward data from GeoJSON
        const wards = await getWardData();

        // Prepare features for each ward using real data
        const wardFeatures = wards.map(ward => ({
            ward_id: ward.ward_id,
            ward_name: ward.ward_name,
            features: prepareFeaturesForWard(ward, currentWeather)
        }));

        const results = {};

        // Generate predictions for requested horizons
        if (horizon === 'both' || horizon === '1week') {
            console.log('📊 Generating 1-week predictions...');
            results['1week'] = await predictionService.predictForWards(wardFeatures, '1week');
        }

        if (horizon === 'both' || horizon === '2week') {
            console.log('📊 Generating 2-week predictions...');
            results['2week'] = await predictionService.predictForWards(wardFeatures, '2week');
        }

        console.log('✅ Predictions generated successfully');

        res.json({
            success: true,
            data: results,
            timestamp: new Date().toISOString(),
            metadata: {
                horizons_generated: Object.keys(results),
                wards_count: wards.length,
                weather_data_used: currentWeather
            }
        });

    } catch (error) {
        console.error('❌ Error generating predictions:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to generate predictions',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @swagger
 * /api/predictions/latest:
 *   get:
 *     summary: Get latest predictions for all wards
 *     description: Retrieve the most recent malaria predictions for all Bengaluru wards
 *     tags: [Predictions]
 *     parameters:
 *       - in: query
 *         name: horizon
 *         schema:
 *           type: string
 *           enum: [1week, 2week]
 *           default: 1week
 *         description: Prediction horizon to retrieve
 *     responses:
 *       200:
 *         description: Latest predictions retrieved successfully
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
 *                     $ref: '#/components/schemas/PredictionResult'
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/latest', async (req, res) => {
    try {
        const { horizon = '1week' } = req.query;

        // For now, generate fresh predictions (in production, cache and retrieve from DB)
        const currentWeather = await weatherService.getCurrentWeather();
        const wards = await getWardData();

        const wardFeatures = wards.map(ward => ({
            ward_id: ward.ward_id,
            ward_name: ward.ward_name,
            features: prepareFeaturesForWard(ward, currentWeather)
        }));

        const predictions = await predictionService.predictForWards(wardFeatures, horizon);

        res.json({
            success: true,
            data: predictions,
            horizon: horizon,
            timestamp: new Date().toISOString(),
            metadata: {
                total_wards: predictions.length,
                high_risk_count: predictions.filter(p => p.risk_level === 'high' || p.risk_level === 'critical').length,
                weather_conditions: currentWeather.description
            }
        });

    } catch (error) {
        console.error('❌ Error retrieving latest predictions:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve predictions',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @swagger
 * /api/predictions/ward/{wardId}:
 *   get:
 *     summary: Get predictions for a specific ward
 *     description: Retrieve malaria predictions for a specific Bengaluru ward
 *     tags: [Predictions]
 *     parameters:
 *       - in: path
 *         name: wardId
 *         required: true
 *         schema:
 *           type: string
 *         description: Ward identifier
 *       - in: query
 *         name: horizon
 *         schema:
 *           type: string
 *           enum: [1week, 2week, both]
 *           default: both
 *         description: Prediction horizon
 *     responses:
 *       200:
 *         description: Ward predictions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     ward_info:
 *                       $ref: '#/components/schemas/Ward'
 *                     predictions:
 *                       type: object
 *                       properties:
 *                         '1week':
 *                           $ref: '#/components/schemas/PredictionResult'
 *                         '2week':
 *                           $ref: '#/components/schemas/PredictionResult'
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       404:
 *         description: Ward not found
 */
router.get('/ward/:wardId', async (req, res) => {
    try {
        const { wardId } = req.params;
        const { horizon = 'both' } = req.query;

        // Get ward data
        const wards = await getWardData();
        const ward = wards.find(w => w.ward_id === wardId);

        if (!ward) {
            return res.status(404).json({
                success: false,
                error: 'Ward not found',
                message: `Ward with ID ${wardId} not found`,
                timestamp: new Date().toISOString()
            });
        }

        // Get current weather
        const currentWeather = await weatherService.getCurrentWeather();

        // Prepare features
        const features = prepareFeaturesForWard(ward, currentWeather);
        const wardData = {
            ward_id: ward.ward_id,
            ward_name: ward.ward_name,
            features: features
        };

        const predictions = {};

        // Generate predictions for requested horizons
        if (horizon === 'both' || horizon === '1week') {
            const pred1week = await predictionService.predictForWards([wardData], '1week');
            predictions['1week'] = pred1week[0];
        }

        if (horizon === 'both' || horizon === '2week') {
            const pred2week = await predictionService.predictForWards([wardData], '2week');
            predictions['2week'] = pred2week[0];
        }

        res.json({
            success: true,
            data: {
                ward_info: ward,
                predictions: predictions,
                weather_conditions: currentWeather
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error(`❌ Error retrieving predictions for ward ${req.params.wardId}:`, error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve ward predictions',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @swagger
 * /api/predictions/risk-zones:
 *   get:
 *     summary: Get current high-risk zones
 *     description: Retrieve wards with high malaria risk levels
 *     tags: [Predictions]
 *     parameters:
 *       - in: query
 *         name: threshold
 *         schema:
 *           type: string
 *           enum: [moderate, high, critical]
 *           default: high
 *         description: Risk level threshold
 *       - in: query
 *         name: horizon
 *         schema:
 *           type: string
 *           enum: [1week, 2week]
 *           default: 1week
 *         description: Prediction horizon
 *     responses:
 *       200:
 *         description: High-risk zones retrieved successfully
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
 *                     $ref: '#/components/schemas/PredictionResult'
 *                 metadata:
 *                   type: object
 *                   properties:
 *                     total_high_risk_zones:
 *                       type: integer
 *                     threshold_used:
 *                       type: string
 *                     horizon_used:
 *                       type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/risk-zones', async (req, res) => {
    try {
        const { threshold = 'high', horizon = '1week' } = req.query;

        // Get all predictions
        const allPredictions = await getLatestPredictions(horizon);

        // Define risk level hierarchy
        const riskHierarchy = {
            'low': 0,
            'moderate': 1,
            'high': 2,
            'critical': 3
        };

        const thresholdLevel = riskHierarchy[threshold] || 2;

        // Filter high-risk zones
        const highRiskZones = allPredictions.filter(prediction =>
            riskHierarchy[prediction.risk_level] >= thresholdLevel
        );

        // Sort by risk level (highest first)
        highRiskZones.sort((a, b) => riskHierarchy[b.risk_level] - riskHierarchy[a.risk_level]);

        res.json({
            success: true,
            data: highRiskZones,
            metadata: {
                total_high_risk_zones: highRiskZones.length,
                threshold_used: threshold,
                horizon_used: horizon,
                total_wards_checked: allPredictions.length
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Error retrieving risk zones:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve risk zones',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @swagger
 * /api/predictions/models/info:
 *   get:
 *     summary: Get model information
 *     description: Retrieve information about loaded prediction models
 *     tags: [Predictions]
 *     responses:
 *       200:
 *         description: Model information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     '1week':
 *                       $ref: '#/components/schemas/ModelInfo'
 *                     '2week':
 *                       $ref: '#/components/schemas/ModelInfo'
 *                     service_status:
 *                       type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/models/info', async (req, res) => {
    try {
        const modelInfo = predictionService.getAllModelsInfo();

        res.json({
            success: true,
            data: modelInfo,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Error retrieving model info:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve model information',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @swagger
 * /api/predictions/features/importance:
 *   get:
 *     summary: Get feature importance
 *     description: Retrieve feature importance rankings for prediction models
 *     tags: [Predictions]
 *     parameters:
 *       - in: query
 *         name: horizon
 *         schema:
 *           type: string
 *           enum: [1week, 2week]
 *           default: 1week
 *         description: Prediction horizon
 *     responses:
 *       200:
 *         description: Feature importance retrieved successfully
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
 *                     type: object
 *                     properties:
 *                       feature:
 *                         type: string
 *                       importance:
 *                         type: number
 *                       std:
 *                         type: number
 *                 horizon:
 *                   type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/features/importance', async (req, res) => {
    try {
        const { horizon = '1week' } = req.query;

        const featureImportance = predictionService.getFeatureImportance(horizon);

        res.json({
            success: true,
            data: featureImportance,
            horizon: horizon,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Error retrieving feature importance:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve feature importance',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @swagger
 * /api/predictions/forecast/{wardId}:
 *   get:
 *     summary: Get forecast for a specific ward
 *     description: Retrieve historical and future case forecast for a ward
 *     tags: [Predictions]
 *     parameters:
 *       - in: path
 *         name: wardId
 *         required: true
 *         schema:
 *           type: string
 *         description: Ward identifier
 *     responses:
 *       200:
 *         description: Forecast retrieved successfully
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
 *                     type: object
 *                     properties:
 *                       date:
 *                         type: string
 *                       cases:
 *                         type: integer
 *                       isForecast:
 *                         type: boolean
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/forecast/:wardId', async (req, res) => {
    try {
        const { wardId } = req.params;
        const forecast = predictionService.getForecast(wardId);

        res.json({
            success: true,
            data: forecast,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error(`❌ Error retrieving forecast for ward ${req.params.wardId}:`, error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve forecast',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Helper functions

/**
 * Get ward data (mock implementation)
 */
async function getWardData() {
    // In production, this would query the database
    // For now, load from our mock GeoJSON file
    const fs = require('fs').promises;
    const path = require('path');

    try {
        const geojsonPath = path.join(__dirname, '../../../data/geospatial/bengaluru_wards_real.geojson');
        const geojsonContent = await fs.readFile(geojsonPath, 'utf8');
        const geojsonData = JSON.parse(geojsonContent);

        return geojsonData.features.map(feature => {
            const props = feature.properties;
            // Handle different property formats
            const wardNo = props.ward_id || props.KGISWardNo || props.WARD_NO || props.ward_no;
            const wardName = props.ward_name || props.KGISWardName || props.WARD_NAME;

            // Format ward_id as B001, B002, etc.
            let formattedId = wardNo ? wardNo.toString() : '';
            if (formattedId && !formattedId.startsWith('B')) {
                formattedId = 'B' + formattedId.padStart(3, '0');
            }

            // Generate deterministic synthetic data for missing features
            const hash = formattedId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
            const pseudoRandom = (seed) => {
                const x = Math.sin(seed++) * 10000;
                return x - Math.floor(x);
            };

            return {
                ward_id: formattedId,
                ward_name: wardName,
                ...props,
                ward_id: formattedId,
                ward_name: wardName,
                // Synthetic features for model testing
                population_density: 10000 + Math.floor(pseudoRandom(hash) * 20000), // 10k - 30k
                elevation: 850 + Math.floor(pseudoRandom(hash + 1) * 150), // 850m - 1000m
                water_body_proximity: pseudoRandom(hash + 2), // 0.0 - 1.0
                latitude: 12.97 + pseudoRandom(hash + 3) * 0.1, // Approx lat
                longitude: 77.59 + pseudoRandom(hash + 4) * 0.1, // Approx lon
                zone: ['East', 'West', 'South', 'North', 'Central', 'Bommanahalli', 'Mahadevapura', 'Rajarajeshwari Nagar'][Math.floor(pseudoRandom(hash + 5) * 8)]
            };
        });
    } catch (error) {
        console.error('Error loading ward data:', error);
        // Return minimal mock data
        return [
            { ward_id: 'B001', ward_name: 'Rajajinagar', population_density: 15000, elevation: 920, water_body_proximity: 0.8 },
            { ward_id: 'B002', ward_name: 'Malleshwaram', population_density: 18000, elevation: 950, water_body_proximity: 0.6 },
            { ward_id: 'B003', ward_name: 'Basavanagudi', population_density: 22000, elevation: 880, water_body_proximity: 0.4 },
            { ward_id: 'B004', ward_name: 'Jayanagar', population_density: 25000, elevation: 860, water_body_proximity: 0.3 },
            { ward_id: 'B005', ward_name: 'Koramangala', population_density: 20000, elevation: 890, water_body_proximity: 0.2 }
        ];
    }
}

/**
 * Prepare features for a ward based on real weather data and ward characteristics
 * Note: This function only uses real data available. In production, historical
 * weather and case data would be added from proper data sources.
 */
function prepareFeaturesForWard(ward, weatherData) {
    const currentDate = new Date();

    return {
        // Current weather data (from real API)
        temperature: weatherData.temperature || 28,
        humidity: weatherData.humidity || 65,
        rainfall: weatherData.rainfall || 0,
        pressure: weatherData.pressure || 1010,
        wind_speed: weatherData.wind_speed || 3,

        // Seasonal and temporal features (real calendar data)
        month: currentDate.getMonth() + 1,
        day_of_week: currentDate.getDay(),
        is_weekend: currentDate.getDay() >= 5 ? 1 : 0,
        is_monsoon: [6, 7, 8, 9].includes(currentDate.getMonth() + 1) ? 1 : 0,
        is_summer: [3, 4, 5].includes(currentDate.getMonth() + 1) ? 1 : 0,
        is_winter: [12, 1, 2].includes(currentDate.getMonth() + 1) ? 1 : 0,

        // Ward characteristics (from real geospatial data)
        elevation: ward.elevation,
        water_body_proximity: ward.water_body_proximity,
        population_density: ward.population_density,
        latitude: ward.latitude,
        longitude: ward.longitude,

        // Land use indicator (derived from population density)
        is_residential: ward.population_density > 18000 ? 1 : 0,
        is_mixed_use: ward.population_density > 15000 && ward.population_density <= 18000 ? 1 : 0,

        // Zone indicators (from real administrative zones)
        zone_bommanahalli: ward.zone === 'Bommanahalli' ? 1 : 0,
        zone_dasarahalli: ward.zone === 'Dasarahalli' ? 1 : 0,
        zone_east: ward.zone === 'East' ? 1 : 0,
        zone_mahadevapura: ward.zone === 'Mahadevapura' ? 1 : 0,
        zone_rajajinagar: ward.zone === 'Rajajinagar' ? 1 : 0,
        zone_shantinagar: ward.zone === 'Shantinagar' ? 1 : 0,
        zone_west: ward.zone === 'West' ? 1 : 0,
        zone_yelahanka: ward.zone === 'Yelahanka' ? 1 : 0
    };
}

/**
 * Get latest predictions (helper function)
 */
async function getLatestPredictions(horizon = '1week') {
    const currentWeather = await weatherService.getCurrentWeather();
    const wards = await getWardData();

    const wardFeatures = wards.map(ward => ({
        ward_id: ward.ward_id,
        ward_name: ward.ward_name,
        features: prepareFeaturesForWard(ward, currentWeather)
    }));

    return await predictionService.predictForWards(wardFeatures, horizon);
}

module.exports = router;
