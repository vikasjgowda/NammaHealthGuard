const fs = require('fs').promises;
const path = require('path');
const { Sequelize, DataTypes } = require('sequelize');

class PredictionService {
    constructor() {
        this.models = {};
        this.modelMetadata = {};
        this.isInitialized = false;
    }

    /**
     * Initialize the prediction service by loading models and metadata
     */
    async initialize() {
        if (this.isInitialized) return;

        try {
            console.log('🔄 Initializing Prediction Service...');

            // Load models directory path
            const modelsDir = path.join(__dirname, '../../../models');

            // Load 1-week prediction model
            await this.loadModel('1week', modelsDir);

            // Load 2-week prediction model
            await this.loadModel('2week', modelsDir);

            this.isInitialized = true;
            console.log('✅ Prediction Service initialized successfully');

        } catch (error) {
            console.error('❌ Failed to initialize Prediction Service:', error.message);
            throw error;
        }
    }

    /**
     * Load a specific prediction model and its metadata
     * @param {string} horizon - '1week' or '2week'
     * @param {string} modelsDir - Path to models directory
     */
    async loadModel(horizon, modelsDir) {
        try {
            // Find the latest model file
            const modelPattern = `best_model_${horizon}_*.joblib`;
            const modelFiles = await fs.readdir(modelsDir);
            const modelFile = modelFiles
                .filter(file => file.match(new RegExp(modelPattern.replace('*', '.*'))))
                .sort()
                .pop();

            if (!modelFile) {
                throw new Error(`No model file found for ${horizon} predictions`);
            }

            // Load model using joblib (we'll use a Python bridge or save as JSON)
            const modelPath = path.join(modelsDir, modelFile);
            console.log(`📥 Loading ${horizon} model: ${modelFile}`);

            // For now, we'll create a mock model loader
            // In production, you'd use a proper joblib loader or convert to ONNX
            this.models[horizon] = await this.loadModelFromFile(modelPath);

            // Load metadata
            const metadataPattern = `model_metadata_${horizon}_*.json`;
            const metadataFile = modelFiles
                .filter(file => file.match(new RegExp(metadataPattern.replace('*', '.*'))))
                .sort()
                .pop();

            if (metadataFile) {
                const metadataPath = path.join(modelsDir, metadataFile);
                const metadataContent = await fs.readFile(metadataPath, 'utf8');
                this.modelMetadata[horizon] = JSON.parse(metadataContent);
                console.log(`📄 Loaded ${horizon} metadata: ${metadataFile}`);
            }

        } catch (error) {
            console.error(`❌ Failed to load ${horizon} model:`, error.message);
            throw error;
        }
    }

    /**
     * Mock model loader - in production, use proper joblib or ONNX
     * @param {string} modelPath
     */
    async loadModelFromFile(modelPath) {
        // This is a placeholder. In production, you'd:
        // 1. Use python-shell to load joblib models
        // 2. Convert models to ONNX format for faster inference
        // 3. Use TensorFlow.js models
        // 4. Implement the model logic directly in JavaScript

        // For now, return a mock prediction function
        return {
            predict: (features) => {
                // Simple mock prediction based on humidity (our most important feature)
                const humidity_14d_avg = features.humidity_14d_avg || 60;
                const rainfall_14d_avg = features.rainfall_14d_avg || 5;
                const month = features.month || 6;

                // Base prediction using our learned patterns
                let prediction = 0;

                // High humidity + rainfall + monsoon season = high risk
                if (humidity_14d_avg > 75 && rainfall_14d_avg > 10 && [6, 7, 8, 9].includes(month)) {
                    prediction = Math.random() * 8 + 2; // 2-10 cases
                } else if (humidity_14d_avg > 70 && [5, 10].includes(month)) {
                    prediction = Math.random() * 3 + 0.5; // 0.5-3.5 cases
                } else {
                    prediction = Math.random() * 0.5; // 0-0.5 cases
                }

                return Math.max(0, Math.round(prediction * 100) / 100); // Round to 2 decimal places
            }
        };
    }

    /**
     * Make predictions for given features
     * @param {Object} features - Feature object
     * @param {string} horizon - '1week' or '2week'
     * @returns {number} Prediction value
     */
    async predict(features, horizon = '1week') {
        if (!this.isInitialized) {
            await this.initialize();
        }

        if (!this.models[horizon]) {
            throw new Error(`Model for ${horizon} predictions not loaded`);
        }

        try {
            const prediction = this.models[horizon].predict(features);
            return prediction;
        } catch (error) {
            console.error(`❌ Prediction failed for ${horizon}:`, error.message);
            throw error;
        }
    }

    /**
     * Make predictions for multiple wards
     * @param {Array} wardFeatures - Array of {ward_id, features} objects
     * @param {string} horizon - '1week' or '2week'
     * @returns {Array} Array of predictions
     */
    async predictForWards(wardFeatures, horizon = '1week') {
        if (!this.isInitialized) {
            await this.initialize();
        }

        const predictions = [];

        for (const wardData of wardFeatures) {
            try {
                const prediction = await this.predict(wardData.features, horizon);
                predictions.push({
                    ward_id: wardData.ward_id,
                    ward_name: wardData.ward_name,
                    prediction: prediction,
                    horizon: horizon,
                    confidence: this.calculateConfidence(prediction),
                    risk_level: this.calculateRiskLevel(prediction),
                    timestamp: new Date().toISOString()
                });
            } catch (error) {
                console.error(`❌ Failed to predict for ward ${wardData.ward_id}:`, error.message);
                predictions.push({
                    ward_id: wardData.ward_id,
                    ward_name: wardData.ward_name,
                    prediction: null,
                    horizon: horizon,
                    error: error.message,
                    timestamp: new Date().toISOString()
                });
            }
        }

        return predictions;
    }

    /**
     * Calculate confidence score based on prediction value
     * @param {number} prediction
     * @returns {string} Confidence level
     */
    calculateConfidence(prediction) {
        if (prediction < 1) return 'high';
        if (prediction < 5) return 'medium';
        if (prediction < 15) return 'low';
        return 'very_low';
    }

    /**
     * Calculate risk level based on prediction value
     * @param {number} prediction
     * @returns {string} Risk level
     */
    calculateRiskLevel(prediction) {
        if (prediction < 1) return 'low';
        if (prediction < 5) return 'moderate';
        if (prediction < 15) return 'high';
        return 'critical';
    }

    /**
     * Get model information
     * @param {string} horizon
     * @returns {Object} Model information
     */
    getModelInfo(horizon = '1week') {
        if (!this.modelMetadata[horizon]) {
            return {
                horizon,
                status: 'not_loaded',
                message: `Model for ${horizon} predictions not loaded`
            };
        }

        const metadata = this.modelMetadata[horizon];
        return {
            horizon,
            status: 'loaded',
            model_type: metadata.model_info?.type || 'Unknown',
            best_params: metadata.model_info?.best_params || {},
            performance: metadata.performance_metrics || {},
            feature_count: metadata.feature_columns?.length || 0,
            training_date: metadata.training_date,
            features: metadata.feature_columns || []
        };
    }

    /**
     * Get all available models information
     * @returns {Object} Models information
     */
    getAllModelsInfo() {
        return {
            '1week': this.getModelInfo('1week'),
            '2week': this.getModelInfo('2week'),
            service_status: this.isInitialized ? 'ready' : 'initializing'
        };
    }

    /**
     * Validate input features for prediction
     * @param {Object} features
     * @returns {Object} Validation result
     */
    validateFeatures(features) {
        const requiredFeatures = [
            'humidity_14d_avg', 'rainfall_14d_avg', 'humidity_7d_avg',
            'month', 'rainfall', 'temperature', 'pressure', 'wind_speed'
        ];

        const missingFeatures = requiredFeatures.filter(feature => !(feature in features));

        return {
            isValid: missingFeatures.length === 0,
            missingFeatures,
            providedFeatures: Object.keys(features)
        };
    }

    /**
     * Get feature importance for a specific horizon
     * @param {string} horizon
     * @returns {Array} Feature importance data
     */
    getFeatureImportance(horizon = '1week') {
        if (!this.modelMetadata[horizon]) {
            return [];
        }

        const metadata = this.modelMetadata[horizon];

        // Return permutation importance as it's more reliable
        if (metadata.feature_analysis?.top_permutation_features) {
            return metadata.feature_analysis.top_permutation_features
                .slice(0, 10)
                .map(feature => ({
                    feature: feature.feature,
                    importance: feature.importance_mean,
                    std: feature.importance_std
                }));
        }

        return [];
    }
}

module.exports = new PredictionService();
