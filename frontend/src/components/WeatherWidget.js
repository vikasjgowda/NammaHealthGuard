import React from 'react';
import { CloudIcon, SunIcon, CloudRainIcon, ThermometerIcon } from '@heroicons/react/24/outline';

const WeatherWidget = ({ weather }) => {
  if (!weather) {
    return (
      <div className="text-center py-8">
        <CloudIcon className="w-12 h-12 text-gray-400 mx-auto mb-2" />
        <p className="text-sm text-gray-600">Weather data not available</p>
      </div>
    );
  }

  const getWeatherIcon = (description) => {
    const desc = description?.toLowerCase() || '';
    if (desc.includes('rain') || desc.includes('drizzle')) {
      return <CloudRainIcon className="w-8 h-8 text-blue-500" />;
    } else if (desc.includes('cloud')) {
      return <CloudIcon className="w-8 h-8 text-gray-500" />;
    } else {
      return <SunIcon className="w-8 h-8 text-yellow-500" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center">
        {getWeatherIcon(weather.description)}
        <div className="ml-3">
          <div className="text-2xl font-bold text-gray-900">{weather.temperature}°C</div>
          <div className="text-sm text-gray-600 capitalize">{weather.description}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="text-center">
          <div className="flex items-center justify-center mb-1">
            <ThermometerIcon className="w-4 h-4 text-red-500 mr-1" />
            <span className="text-xs text-gray-600">Humidity</span>
          </div>
          <div className="text-lg font-semibold text-gray-900">{weather.humidity}%</div>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center mb-1">
            <CloudRainIcon className="w-4 h-4 text-blue-500 mr-1" />
            <span className="text-xs text-gray-600">Rainfall</span>
          </div>
          <div className="text-lg font-semibold text-gray-900">{weather.rainfall?.toFixed(1) || 0}mm</div>
        </div>
      </div>

      <div className="pt-3 border-t border-gray-200">
        <div className="text-xs text-gray-500 text-center">
          Last updated: {new Date(weather.timestamp || Date.now()).toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
};

export default WeatherWidget;
