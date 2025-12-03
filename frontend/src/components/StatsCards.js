import React from 'react';
import { ChartBarIcon, MapPinIcon, CloudIcon, ExclamationTriangleIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';

const StatsCards = ({ data }) => {
  const { predictions, wards, weather } = data;

  // Calculate statistics
  const totalWards = wards.length;
  const totalPredictions = predictions.length;
  const highRiskCount = predictions.filter(p => p.risk_level === 'high' || p.risk_level === 'critical').length;
  const totalPredictedCases = predictions.reduce((sum, p) => sum + (p.prediction || 0), 0);
  const avgCasesPerWard = totalPredictions > 0 ? (totalPredictedCases / totalPredictions).toFixed(2) : '0.00';
  const lowRiskCount = predictions.filter(p => p.risk_level === 'low').length;

  const stats = [
    {
      name: 'Total Wards',
      value: totalWards,
      icon: MapPinIcon,
      color: 'brand',
      description: 'Monitored Zones',
      trend: '+100%',
      trendUp: true
    },
    {
      name: 'Safe Zones',
      value: lowRiskCount,
      icon: ShieldCheckIcon,
      color: 'green',
      description: `${((lowRiskCount / totalWards) * 100).toFixed(0)}% Low Risk`,
      trend: 'Optimal',
      trendUp: true
    },
    {
      name: 'High Risk',
      value: highRiskCount,
      icon: ExclamationTriangleIcon,
      color: 'red',
      description: 'Require Action',
      trend: highRiskCount > 0 ? 'Alert' : 'Clear',
      trendUp: highRiskCount === 0
    },
    {
      name: 'Avg Cases',
      value: avgCasesPerWard,
      icon: ChartBarIcon,
      color: 'accent',
      description: 'Per Ward',
      trend: 'Stable',
      trendUp: true
    },
    {
      name: 'Weather',
      value: weather?.temperature ? `${typeof weather.temperature === 'number' ? weather.temperature.toFixed(1) : weather.temperature}°C` : '--',
      icon: CloudIcon,
      color: 'orange',
      description: weather?.description || 'Monitoring',
      trend: 'Live',
      trendUp: true
    }
  ];

  const getColorClasses = (color) => {
    const colors = {
      brand: 'bg-brand-50 text-brand-600 dark:bg-brand-950/30 dark:text-brand-400 group-hover:bg-brand-600 group-hover:text-white dark:group-hover:bg-brand-600 dark:group-hover:text-white',
      green: 'bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400 group-hover:bg-green-600 group-hover:text-white dark:group-hover:bg-green-600 dark:group-hover:text-white',
      red: 'bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400 group-hover:bg-red-600 group-hover:text-white dark:group-hover:bg-red-600 dark:group-hover:text-white',
      accent: 'bg-accent-50 text-accent-600 dark:bg-accent-950/30 dark:text-accent-400 group-hover:bg-accent-600 group-hover:text-white dark:group-hover:bg-accent-600 dark:group-hover:text-white',
      orange: 'bg-orange-50 text-orange-600 dark:bg-orange-950/30 dark:text-orange-400 group-hover:bg-orange-600 group-hover:text-white dark:group-hover:bg-orange-600 dark:group-hover:text-white',
    };
    return colors[color] || colors.brand;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
      {stats.map((stat, index) => (
        <div
          key={index}
          className="glass-card p-6 relative overflow-hidden group cursor-default"
        >
          <div className="flex justify-between items-start mb-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors duration-300 ${getColorClasses(stat.color)}`}>
              <stat.icon className="w-6 h-6" />
            </div>
            {stat.trend && (
              <span className={`text-xs font-bold px-2 py-1 rounded-full border ${stat.trendUp
                ? 'bg-green-50 text-green-700 border-green-100'
                : 'bg-red-50 text-red-700 border-red-100'
                }`}>
                {stat.trend}
              </span>
            )}
          </div>

          <div>
            <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">{stat.name}</h3>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-bold text-slate-800 dark:text-slate-100 group-hover:text-brand-700 dark:group-hover:text-brand-300 transition-colors duration-300">
                {stat.value}
              </span>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 font-medium">
              {stat.description}
            </p>
          </div>

          {/* Decorative background element */}
          <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-900 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10"></div>
        </div>
      ))}
    </div>
  );
};

export default StatsCards;
