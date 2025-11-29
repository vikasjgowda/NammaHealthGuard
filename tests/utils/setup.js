// Jest setup file for NammaHealthGuard tests

// Set up test environment variables
process.env.NODE_ENV = 'test';
process.env.API_BASE_URL = 'http://localhost:3001';

// Configure axios defaults for tests
const axios = require('axios');
axios.defaults.baseURL = 'http://localhost:3001';
axios.defaults.timeout = 10000;

// Global test utilities
global.testConfig = {
  apiBaseUrl: 'http://localhost:3001',
  frontendUrl: 'http://localhost:3000',
  testTimeout: 10000,
  retryAttempts: 3,
  retryDelay: 1000
};

// Helper function for waiting
global.wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper function for retrying operations
global.retry = async (operation, attempts = 3, delay = 1000) => {
  for (let i = 0; i < attempts; i++) {
    try {
      return await operation();
    } catch (error) {
      if (i === attempts - 1) throw error;
      await wait(delay);
    }
  }
};

// Mock data generators
global.generateMockWard = (id = 'B001') => ({
  ward_id: id,
  ward_name: `Ward ${id}`,
  population_density: Math.floor(Math.random() * 20000) + 10000,
  elevation: Math.floor(Math.random() * 500) + 800,
  water_body_proximity: Math.random(),
  latitude: 12.97 + (Math.random() - 0.5) * 0.1,
  longitude: 77.6 + (Math.random() - 0.5) * 0.1
});

global.generateMockPrediction = (wardId = 'B001') => ({
  ward_id: wardId,
  ward_name: `Ward ${wardId}`,
  prediction: Math.random() * 10,
  risk_level: ['low', 'moderate', 'high', 'critical'][Math.floor(Math.random() * 4)],
  confidence: ['high', 'medium', 'low'][Math.floor(Math.random() * 3)],
  timestamp: new Date().toISOString(),
  horizon: '1week'
});

global.generateMockWeather = () => ({
  temperature: Math.floor(Math.random() * 20) + 20, // 20-40°C
  humidity: Math.floor(Math.random() * 40) + 40, // 40-80%
  rainfall: Math.random() * 50, // 0-50mm
  pressure: Math.floor(Math.random() * 20) + 1000, // 1000-1020 hPa
  wind_speed: Math.random() * 10, // 0-10 km/h
  description: ['Sunny', 'Partly cloudy', 'Cloudy', 'Light rain'][Math.floor(Math.random() * 4)],
  timestamp: new Date().toISOString()
});

// Custom matchers
expect.extend({
  toBeValidWard(received) {
    const pass = received &&
                 typeof received.ward_id === 'string' &&
                 typeof received.ward_name === 'string' &&
                 typeof received.population_density === 'number';

    return {
      message: () => `Expected ${received} to be a valid ward object`,
      pass
    };
  },

  toBeValidPrediction(received) {
    const pass = received &&
                 typeof received.ward_id === 'string' &&
                 typeof received.prediction === 'number' &&
                 ['low', 'moderate', 'high', 'critical'].includes(received.risk_level);

    return {
      message: () => `Expected ${received} to be a valid prediction object`,
      pass
    };
  },

  toBeValidWeather(received) {
    const pass = received &&
                 typeof received.temperature === 'number' &&
                 typeof received.humidity === 'number' &&
                 typeof received.description === 'string';

    return {
      message: () => `Expected ${received} to be a valid weather object`,
      pass
    };
  }
});

// Console suppression for cleaner test output
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeAll(() => {
  // Suppress console warnings/errors during tests unless explicitly needed
  console.error = (...args) => {
    if (args[0] && args[0].includes && args[0].includes('Warning:')) {
      return; // Suppress React warnings
    }
    originalConsoleError.apply(console, args);
  };

  console.warn = (...args) => {
    if (args[0] && args[0].includes && args[0].includes('Warning:')) {
      return; // Suppress React warnings
    }
    originalConsoleWarn.apply(console, args);
  };
});

afterAll(() => {
  // Restore original console methods
  console.error = originalConsoleError;
  console.warn = originalConsoleWarn;
});

// Global test hooks
beforeEach(() => {
  // Reset any global state before each test
  jest.clearAllMocks();
});

afterEach(() => {
  // Cleanup after each test
  jest.clearAllTimers();
});
