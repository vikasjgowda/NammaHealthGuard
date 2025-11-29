const axios = require('axios');

const API_BASE_URL = 'http://localhost:3001';

describe('Predictions API', () => {
  const client = axios.create({
    baseURL: API_BASE_URL,
    timeout: 5000,
    headers: {
      'Content-Type': 'application/json'
    }
  });

  describe('GET /api/predictions/latest', () => {
    test('should return latest predictions successfully', async () => {
      const response = await client.get('/api/predictions/latest');

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('success', true);
      expect(response.data).toHaveProperty('data');
      expect(response.data).toHaveProperty('timestamp');
      expect(response.data).toHaveProperty('horizon');
      expect(response.data).toHaveProperty('metadata');

      // Check data structure
      expect(Array.isArray(response.data.data)).toBe(true);
      expect(response.data.data.length).toBeGreaterThan(0);

      // Check prediction object structure
      const firstPrediction = response.data.data[0];
      expect(firstPrediction).toHaveProperty('ward_id');
      expect(firstPrediction).toHaveProperty('ward_name');
      expect(firstPrediction).toHaveProperty('prediction');
      expect(firstPrediction).toHaveProperty('risk_level');
      expect(firstPrediction).toHaveProperty('confidence');
      expect(firstPrediction).toHaveProperty('timestamp');

      // Validate prediction value
      expect(typeof firstPrediction.prediction).toBe('number');
      expect(firstPrediction.prediction).toBeGreaterThanOrEqual(0);

      // Validate risk level
      expect(['low', 'moderate', 'high', 'critical']).toContain(firstPrediction.risk_level);
    });

    test('should support horizon parameter', async () => {
      const response = await client.get('/api/predictions/latest?horizon=1week');

      expect(response.status).toBe(200);
      expect(response.data.horizon).toBe('1week');
    });

    test('should return different data for different horizons', async () => {
      const response1week = await client.get('/api/predictions/latest?horizon=1week');
      const response2week = await client.get('/api/predictions/latest?horizon=2week');

      expect(response1week.data.horizon).toBe('1week');
      expect(response2week.data.horizon).toBe('2week');
      expect(response1week.data.timestamp).not.toBe(response2week.data.timestamp);
    });
  });

  describe('POST /api/predictions/generate', () => {
    test('should generate predictions for both horizons', async () => {
      const response = await client.post('/api/predictions/generate', {
        horizon: 'both'
      });

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('success', true);
      expect(response.data).toHaveProperty('data');
      expect(response.data.data).toHaveProperty('1week');
      expect(response.data.data).toHaveProperty('2week');

      // Check both horizons have data
      expect(Array.isArray(response.data.data['1week'])).toBe(true);
      expect(Array.isArray(response.data.data['2week'])).toBe(true);
      expect(response.data.data['1week'].length).toBeGreaterThan(0);
      expect(response.data.data['2week'].length).toBeGreaterThan(0);
    });

    test('should generate predictions for single horizon', async () => {
      const response = await client.post('/api/predictions/generate', {
        horizon: '1week'
      });

      expect(response.status).toBe(200);
      expect(response.data.data).toHaveProperty('1week');
      expect(response.data.data).not.toHaveProperty('2week');
    });
  });

  describe('GET /api/predictions/ward/:wardId', () => {
    test('should return predictions for specific ward', async () => {
      const response = await client.get('/api/predictions/ward/B001');

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('success', true);
      expect(response.data).toHaveProperty('data');
      expect(response.data.data).toHaveProperty('ward_info');
      expect(response.data.data).toHaveProperty('predictions');

      // Check ward info
      expect(response.data.data.ward_info.ward_id).toBe('B001');
      expect(response.data.data.ward_info.ward_name).toBeDefined();

      // Check predictions structure
      expect(response.data.data.predictions).toHaveProperty('1week');
      expect(response.data.data.predictions['1week']).toHaveProperty('prediction');
      expect(response.data.data.predictions['1week']).toHaveProperty('risk_level');
    });

    test('should return 404 for non-existent ward', async () => {
      try {
        await client.get('/api/predictions/ward/B999');
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(404);
        expect(error.response.data).toHaveProperty('error', 'Ward not found');
      }
    });

    test('should support horizon parameter for ward predictions', async () => {
      const response = await client.get('/api/predictions/ward/B001?horizon=2week');

      expect(response.status).toBe(200);
      expect(response.data.data.predictions).toHaveProperty('2week');
      expect(response.data.data.predictions).not.toHaveProperty('1week');
    });
  });

  describe('GET /api/predictions/risk-zones', () => {
    test('should return high-risk zones', async () => {
      const response = await client.get('/api/predictions/risk-zones');

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('success', true);
      expect(response.data).toHaveProperty('data');
      expect(response.data).toHaveProperty('metadata');

      // Check metadata
      expect(response.data.metadata).toHaveProperty('total_high_risk_zones');
      expect(response.data.metadata).toHaveProperty('threshold_used');
      expect(response.data.metadata).toHaveProperty('horizon_used');
      expect(response.data.metadata).toHaveProperty('total_wards_checked');

      // Data should be an array (may be empty if no high-risk zones)
      expect(Array.isArray(response.data.data)).toBe(true);
    });

    test('should filter by risk threshold', async () => {
      const response = await client.get('/api/predictions/risk-zones?threshold=critical');

      expect(response.status).toBe(200);
      expect(response.data.metadata.threshold_used).toBe('critical');

      // All returned zones should be critical risk
      response.data.data.forEach(zone => {
        expect(zone.risk_level).toBe('critical');
      });
    });

    test('should support horizon parameter', async () => {
      const response = await client.get('/api/predictions/risk-zones?horizon=2week');

      expect(response.status).toBe(200);
      expect(response.data.metadata.horizon_used).toBe('2week');
    });
  });

  describe('GET /api/predictions/models/info', () => {
    test('should return model information', async () => {
      const response = await client.get('/api/predictions/models/info');

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('success', true);
      expect(response.data).toHaveProperty('data');

      // Check model info structure
      expect(response.data.data).toHaveProperty('1week');
      expect(response.data.data).toHaveProperty('2week');
      expect(response.data.data).toHaveProperty('service_status');

      // Check individual model structure
      const model1week = response.data.data['1week'];
      expect(model1week).toHaveProperty('status');
      expect(model1week).toHaveProperty('model_type');
      expect(model1week).toHaveProperty('performance');
      expect(model1week).toHaveProperty('feature_count');
    });
  });

  describe('GET /api/predictions/features/importance', () => {
    test('should return feature importance for 1-week model', async () => {
      const response = await client.get('/api/predictions/features/importance');

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('success', true);
      expect(response.data).toHaveProperty('data');
      expect(response.data).toHaveProperty('horizon', '1week');

      // Feature importance should be an array
      expect(Array.isArray(response.data.data)).toBe(true);

      if (response.data.data.length > 0) {
        const firstFeature = response.data.data[0];
        expect(firstFeature).toHaveProperty('feature');
        expect(firstFeature).toHaveProperty('importance');
        expect(firstFeature).toHaveProperty('std');
      }
    });

    test('should return feature importance for 2-week model', async () => {
      const response = await client.get('/api/predictions/features/importance?horizon=2week');

      expect(response.status).toBe(200);
      expect(response.data.horizon).toBe('2week');
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid horizon parameter gracefully', async () => {
      try {
        await client.get('/api/predictions/latest?horizon=invalid');
        // If it doesn't throw, check that it defaults appropriately
        const response = await client.get('/api/predictions/latest?horizon=invalid');
        expect(response.status).toBe(200); // Should handle gracefully
      } catch (error) {
        // Should not crash the API
        expect(error.response.status).toBeLessThan(500);
      }
    });

    test('should handle network timeouts gracefully', async () => {
      // Set very short timeout to test timeout handling
      const timeoutClient = axios.create({
        baseURL: API_BASE_URL,
        timeout: 1, // 1ms timeout
      });

      try {
        await timeoutClient.get('/api/predictions/latest');
        fail('Should have timed out');
      } catch (error) {
        expect(error.code).toBe('ECONNABORTED');
      }
    });
  });

  describe('Data Consistency', () => {
    test('should return consistent ward counts across endpoints', async () => {
      const [predictionsRes, wardsRes] = await Promise.all([
        client.get('/api/predictions/latest'),
        client.get('/api/wards')
      ]);

      expect(predictionsRes.data.data.length).toBe(wardsRes.data.data.length);
    });

    test('should return valid risk level values', async () => {
      const response = await client.get('/api/predictions/latest');
      const validRiskLevels = ['low', 'moderate', 'high', 'critical'];

      response.data.data.forEach(prediction => {
        expect(validRiskLevels).toContain(prediction.risk_level);
        expect(prediction.prediction).toBeGreaterThanOrEqual(0);
        expect(['high', 'medium', 'low']).toContain(prediction.confidence);
      });
    });
  });
});
