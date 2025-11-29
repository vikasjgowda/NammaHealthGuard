import React from 'react';
import { CloudIcon, SunIcon, BeakerIcon, ArrowTrendingUpIcon } from '@heroicons/react/24/outline';

const WeatherWidget = ({ weather }) => {
  if (!weather) return (
    <div className="flex items-center justify-center h-40 text-slate-400">
      <div className="text-center">
        <CloudIcon className="w-10 h-10 mx-auto mb-2 opacity-50" />
        <p>Weather data unavailable</p>
      </div>
    </div>
  );

  const { temperature, humidity, rainfall, wind_speed, description } = weather;

  const formatValue = (val) => {
    return typeof val === 'number' ? val.toFixed(1) : val;
  };

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="text-5xl font-bold text-slate-800 tracking-tight">
            {formatValue(temperature)}°
          </div>
          <div className="text-slate-500 font-medium mt-1 capitalize flex items-center">
            {description || 'Partly Cloudy'}
          </div>
        </div>
        <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center text-orange-500 shadow-inner">
          <SunIcon className="w-10 h-10" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-blue-50/50 rounded-xl p-3 border border-blue-100">
          <div className="flex items-center space-x-2 mb-1">
            <BeakerIcon className="w-4 h-4 text-blue-500" />
            <span className="text-xs font-medium text-slate-500 uppercase">Humidity</span>
          </div>
          <div className="text-lg font-bold text-slate-800">{formatValue(humidity)}%</div>
        </div>

        <div className="bg-indigo-50/50 rounded-xl p-3 border border-indigo-100">
          <div className="flex items-center space-x-2 mb-1">
            <CloudIcon className="w-4 h-4 text-indigo-500" />
            <span className="text-xs font-medium text-slate-500 uppercase">Rainfall</span>
          </div>
          <div className="text-lg font-bold text-slate-800">{formatValue(rainfall)}mm</div>
        </div>

        <div className="bg-slate-50/50 rounded-xl p-3 border border-slate-100 col-span-2">
          <div className="flex items-center space-x-2 mb-1">
            <ArrowTrendingUpIcon className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-medium text-slate-500 uppercase">Malaria Impact</span>
          </div>
          <div className="text-sm text-slate-600 leading-relaxed">
            Current conditions are <span className="font-bold text-amber-600">moderately favorable</span> for mosquito breeding.
          </div>
        </div>
      </div>
    </div>
  );
};

export default WeatherWidget;
