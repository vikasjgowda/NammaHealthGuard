
// API service for NammaHealthGuard frontend
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

// Authentication helper functions
const getAuthToken = () => localStorage.getItem('authToken');
const getUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};
const setAuthToken = (token) => localStorage.setItem('authToken', token);
const setUser = (user) => localStorage.setItem('user', JSON.stringify(user));
const clearAuth = () => {
  localStorage.removeItem('authToken');
  localStorage.removeItem('user');
};

class ApiService {
  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const authToken = getAuthToken();

    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(authToken && { Authorization: `Bearer ${authToken}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);

      if (response.status === 401) {
        // Token expired or invalid
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        window.location.reload(); // Force reload to reset app state to login
        throw new Error('Session expired. Please login again.');
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // Ward data endpoints
  async getWards() {
    const response = await this.request('/api/wards');
    return response.data || [];
  }

  async getWard(wardId) {
    const response = await this.request(`/api/wards/${wardId}`);
    return response.data;
  }

  // Prediction endpoints
  async getLatestPredictions(horizon = '1week') {
    const response = await this.request(`/api/predictions/latest?horizon=${horizon}`);
    return response.data || [];
  }

  async generatePredictions(horizon = 'both') {
    const response = await this.request('/api/predictions/generate', {
      method: 'POST',
      body: JSON.stringify({ horizon }),
    });
    return response.data;
  }

  async getWardPredictions(wardId, horizon = 'both') {
    const response = await this.request(`/api/predictions/ward/${wardId}?horizon=${horizon}`);
    return response.data;
  }

  async getRiskZones(threshold = 'high', horizon = '1week') {
    const response = await this.request(`/api/predictions/risk-zones?threshold=${threshold}&horizon=${horizon}`);
    return response.data || [];
  }

  async getModelInfo() {
    const response = await this.request('/api/predictions/models/info');
    return response.data;
  }

  async getFeatureImportance(horizon = '1week') {
    const response = await this.request(`/api/predictions/features/importance?horizon=${horizon}`);
    return response.data;
  }

  // Weather endpoints
  async getCurrentWeather() {
    const response = await this.request('/api/weather/current');
    return response.data;
  }

  // Health check
  async getHealth() {
    const response = await this.request('/health');
    return response;
  }
}

// Export singleton instance
export default new ApiService();
