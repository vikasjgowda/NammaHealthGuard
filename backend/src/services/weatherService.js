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
      throw error;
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
      throw error;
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
   * Get historical weather data from external API
   * @param {Date} startDate
   * @param {Date} endDate
   * @returns {Promise<Array>} Historical weather data
   */
  async getHistoricalWeather(startDate, endDate) {
    try {
      // Use a weather API that supports historical data
      // For now, this would need to be implemented with a service like Visual Crossing Weather API
      // or a similar service that provides historical weather data
      throw new Error('Historical weather API not implemented yet');
    } catch (error) {
      console.error('Error fetching historical weather:', error.message);
      throw error;
    }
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
