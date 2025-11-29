import React from 'react';
import { ChartBarIcon, MapPinIcon, CloudIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

const StatsCards = ({ data }) => {
  const { predictions, wards, weather, hospitalAdmissions } = data;

  // Calculate statistics
  const totalWards = wards.length;
  const totalPredictions = predictions.length;
  const highRiskCount = predictions.filter(p => p.risk_level === 'high' || p.risk_level === 'critical').length;
  const totalPredictedCases = predictions.reduce((sum, p) => sum + (p.prediction || 0), 0);
  const avgCasesPerWard = totalPredictions > 0 ? (totalPredictedCases / totalPredictions).toFixed(2) : '0.00';

  const stats = [
    {
      name: 'Total Wards',
      value: totalWards,
      icon: MapPinIcon,
      color: 'blue',
      description: 'Bengaluru wards monitored'
    },
    {
      name: 'High Risk Zones',
      value: highRiskCount,
      icon: ExclamationTriangleIcon,
      color: 'red',
      description: `${((highRiskCount / totalWards) * 100).toFixed(1)}% of total wards`
    },
    {
      name: 'Predicted Cases',
      value: totalPredictedCases.toFixed(1),
      icon: ChartBarIcon,
      color: 'green',
      description: `Avg ${avgCasesPerWard} per ward`
    },
    {
      name: 'Weather Impact',
      value: weather?.temperature ? `${weather.temperature}°C` : 'N/A',
      icon: CloudIcon,
      color: 'yellow',
      description: weather?.description || 'Weather conditions'
    }
  ];

  return (
    <div className="stats-grid">
      {stats.map((stat, index) => (
        <div key={index} className="card">
          <div className="flex items-center">
            <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
              stat.color === 'blue' ? 'bg-blue-100' :
              stat.color === 'red' ? 'bg-red-100' :
              stat.color === 'green' ? 'bg-green-100' :
              'bg-yellow-100'
            }`}>
              <stat.icon className={`w-5 h-5 ${
                stat.color === 'blue' ? 'text-blue-600' :
                stat.color === 'red' ? 'text-red-600' :
                stat.color === 'green' ? 'text-green-600' :
                'text-yellow-600'
              }`} />
            </div>
            <div className="ml-4">
              <div className="text-sm font-medium text-gray-500">{stat.name}</div>
              <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
              <div className="text-xs text-gray-600">{stat.description}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default StatsCards;
