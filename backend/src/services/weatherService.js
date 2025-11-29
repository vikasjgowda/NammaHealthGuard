const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');

class WeatherService {
  constructor() {
    this.apiKey = process.env.OPENWEATHER_API_KEY;
    this.baseUrl = process.env.WEATHER_API_BASE_URL || 'https://api.openweathermap.org/data/2.5';
    this.cacheFile = path.join(__dirname, '../../data/weather_cache.json');
  }

  /**
   * Fetch current weather data for Bengaluru
   * @returns {Promise<Object>} Weather data
   */
  async getCurrentWeather() {
    try {
      const url = `${this.baseUrl}/weather`;
      const params = {
        q: 'Bengaluru,IN',
        appid: this.apiKey,
        units: 'metric'
      };

      const response = await axios.get(url, { params });
      return this.formatWeatherData(response.data);
    } catch (error) {
      console.error('Error fetching current weather:', error.message);
      return this.getMockWeatherData();
    }
  }

  /**
   * Fetch 5-day weather forecast for Bengaluru
   * @returns {Promise<Array>} Weather forecast data
   */
  async getWeatherForecast() {
    try {
      const url = `${this.baseUrl}/forecast`;
      const params = {
        q: 'Bengaluru,IN',
        appid: this.apiKey,
        units: 'metric'
      };

      const response = await axios.get(url, { params });
      return this.formatForecastData(response.data);
    } catch (error) {
      console.error('Error fetching weather forecast:', error.message);
      return this.getMockForecastData();
    }
  }

  /**
   * Fetch historical weather data (mock implementation)
   * @param {Date} startDate
   * @param {Date} endDate
   * @returns {Promise<Array>} Historical weather data
   */
  async getHistoricalWeather(startDate, endDate) {
    // For now, return mock historical data
    // In production, you might use a weather API that supports historical data
    return this.generateHistoricalData(startDate, endDate);
  }

  /**
   * Format current weather data from OpenWeatherMap API
   * @param {Object} data
   * @returns {Object} Formatted weather data
   */
  formatWeatherData(data) {
    return {
      date: new Date().toISOString().split('T')[0],
      temperature: data.main.temp,
      humidity: data.main.humidity,
      rainfall: data.rain ? data.rain['1h'] || 0 : 0,
      pressure: data.main.pressure,
      wind_speed: data.wind.speed,
      description: data.weather[0].description,
      location: data.name,
      coordinates: {
        lat: data.coord.lat,
        lon: data.coord.lon
      }
    };
  }

  /**
   * Format forecast data from OpenWeatherMap API
   * @param {Object} data
   * @returns {Array} Formatted forecast data
   */
  formatForecastData(data) {
    return data.list.map(item => ({
      date: new Date(item.dt * 1000).toISOString().split('T')[0],
      time: new Date(item.dt * 1000).toISOString().split('T')[1].substring(0, 5),
      temperature: item.main.temp,
      humidity: item.main.humidity,
      rainfall: item.rain ? item.rain['3h'] || 0 : 0,
      pressure: item.main.pressure,
      wind_speed: item.wind.speed,
      description: item.weather[0].description
    }));
  }

  /**
   * Generate mock weather data for development
   * @returns {Object} Mock weather data
   */
  getMockWeatherData() {
    const today = new Date().toISOString().split('T')[0];
    return {
      date: today,
      temperature: 28 + Math.random() * 5, // 28-33°C
      humidity: 60 + Math.random() * 20, // 60-80%
      rainfall: Math.random() * 10, // 0-10mm
      pressure: 1010 + Math.random() * 10,
      wind_speed: 2 + Math.random() * 3,
      description: 'Partly cloudy',
      location: 'Bengaluru',
      coordinates: { lat: 12.9716, lon: 77.5946 }
    };
  }

  /**
   * Generate mock forecast data for development
   * @returns {Array} Mock forecast data
   */
  getMockForecastData() {
    const forecast = [];
    for (let i = 0; i < 40; i += 8) { // 5 days, every 3 hours
      const date = new Date();
      date.setDate(date.getDate() + Math.floor(i / 8));

      forecast.push({
        date: date.toISOString().split('T')[0],
        time: `${String(Math.floor(i % 24 / 3) * 3).padStart(2, '0')}:00`,
        temperature: 26 + Math.random() * 8,
        humidity: 55 + Math.random() * 25,
        rainfall: Math.random() * 15,
        pressure: 1008 + Math.random() * 12,
        wind_speed: 1 + Math.random() * 4,
        description: ['Clear sky', 'Few clouds', 'Scattered clouds', 'Broken clouds'][Math.floor(Math.random() * 4)]
      });
    }
    return forecast;
  }

  /**
   * Generate mock historical weather data
   * @param {Date} startDate
   * @param {Date} endDate
   * @returns {Array} Historical weather data
   */
  generateHistoricalData(startDate, endDate) {
    const data = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      // Simulate seasonal patterns (higher rainfall in monsoon months)
      const month = currentDate.getMonth() + 1;
      const isMonsoon = month >= 6 && month <= 9;

      data.push({
        date: currentDate.toISOString().split('T')[0],
        temperature: 25 + Math.random() * 8 + (isMonsoon ? -2 : 2),
        humidity: 50 + Math.random() * 30 + (isMonsoon ? 10 : 0),
        rainfall: isMonsoon ? Math.random() * 20 : Math.random() * 5,
        pressure: 1005 + Math.random() * 15,
        wind_speed: 1 + Math.random() * 3
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return data;
  }

  /**
   * Cache weather data to file
   * @param {Object} data
   * @param {string} type - 'current', 'forecast', or 'historical'
   */
  async cacheWeatherData(data, type = 'current') {
    try {
      let cache = {};
      try {
        const cacheContent = await fs.readFile(this.cacheFile, 'utf8');
        cache = JSON.parse(cacheContent);
      } catch (error) {
        // Cache file doesn't exist, create new one
      }

      cache[type] = {
        data,
        timestamp: new Date().toISOString()
      };

      await fs.writeFile(this.cacheFile, JSON.stringify(cache, null, 2));
    } catch (error) {
      console.error('Error caching weather data:', error.message);
    }
  }

  /**
   * Get cached weather data
   * @param {string} type
   * @returns {Object|null} Cached data or null
   */
  async getCachedWeatherData(type = 'current') {
    try {
      const cacheContent = await fs.readFile(this.cacheFile, 'utf8');
      const cache = JSON.parse(cacheContent);

      if (cache[type]) {
        const cacheAge = new Date() - new Date(cache[type].timestamp);
        // Cache valid for 1 hour for current, 6 hours for forecast
        const maxAge = type === 'current' ? 3600000 : 21600000;

        if (cacheAge < maxAge) {
          return cache[type].data;
        }
      }
    } catch (error) {
      // Cache doesn't exist or is invalid
    }
    return null;
  }
}

module.exports = new WeatherService();
