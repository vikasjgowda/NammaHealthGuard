import React, { useState, useEffect } from 'react';
import MalariaMap from './MalariaMap';
import StatsCards from './StatsCards';
import WeatherWidget from './WeatherWidget';
import PredictionsTable from './PredictionsTable';
import { ArrowPathIcon, MapPinIcon, CloudIcon, ChartBarIcon } from '@heroicons/react/24/outline';

const Dashboard = ({ data, onRefresh }) => {
  const [selectedWard, setSelectedWard] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setTimeout(() => setRefreshing(false), 1000);
  };

  const handleWardSelect = (ward) => {
    setSelectedWard(ward);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <ChartBarIcon className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="ml-4">
                <h1 className="text-2xl font-bold text-gray-900">NammaHealthGuard</h1>
                <p className="text-sm text-gray-600">AI-Powered Malaria Surveillance Dashboard</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-600">
                Last updated: {new Date().toLocaleTimeString()}
              </div>
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="btn-primary flex items-center space-x-2 disabled:opacity-50"
              >
                <ArrowPathIcon className={`w-4 h-4 ${refreshing ? 'loading-spinner' : ''}`} />
                <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="mb-8">
          <StatsCards data={data} />
        </div>

        {/* Dashboard Grid */}
        <div className="dashboard-grid">
          {/* Left Column - Map */}
          <div className="space-y-6">
            {/* Malaria Risk Map */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title flex items-center">
                  <MapPinIcon className="w-5 h-5 mr-2 text-blue-600" />
                  Malaria Risk Zones - Bengaluru Wards
                </h2>
                <p className="card-description">
                  Interactive map showing AI-predicted malaria risk levels across Bengaluru wards
                </p>
              </div>
              <div className="map-container">
                <MalariaMap
                  predictions={data.predictions}
                  wards={data.wards}
                  onWardSelect={handleWardSelect}
                />
              </div>
            </div>

            {/* Predictions Table */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Ward Predictions</h3>
                <p className="card-description">
                  Detailed predictions for each ward with confidence scores
                </p>
              </div>
              <PredictionsTable
                predictions={data.predictions}
                selectedWard={selectedWard}
                onWardSelect={handleWardSelect}
              />
            </div>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Weather Widget */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title flex items-center">
                  <CloudIcon className="w-5 h-5 mr-2 text-blue-600" />
                  Current Weather
                </h3>
                <p className="card-description">
                  Weather conditions affecting malaria transmission
                </p>
              </div>
              <WeatherWidget weather={data.weather} />
            </div>

            {/* Risk Legend */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Risk Level Legend</h3>
              </div>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-4 h-4 bg-green-500 rounded"></div>
                  <span className="text-sm text-gray-700">Low Risk (0-1 cases)</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-4 h-4 bg-yellow-500 rounded"></div>
                  <span className="text-sm text-gray-700">Moderate Risk (1-5 cases)</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-4 h-4 bg-red-500 rounded"></div>
                  <span className="text-sm text-gray-700">High Risk (5-15 cases)</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-4 h-4 bg-red-900 rounded"></div>
                  <span className="text-sm text-gray-700">Critical Risk (15+ cases)</span>
                </div>
              </div>
            </div>

            {/* Ward Details (when selected) */}
            {selectedWard && (
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Ward Details</h3>
                  <p className="card-description">{selectedWard.ward_name}</p>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Ward ID:</span>
                    <span className="text-sm font-medium">{selectedWard.ward_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Population:</span>
                    <span className="text-sm font-medium">{selectedWard.population_density?.toLocaleString() || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Elevation:</span>
                    <span className="text-sm font-medium">{selectedWard.elevation || 'N/A'}m</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Water Proximity:</span>
                    <span className="text-sm font-medium">{selectedWard.water_body_proximity || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Predicted Cases:</span>
                    <span className="text-sm font-medium text-blue-600">
                      {selectedWard.prediction?.toFixed(2) || 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Risk Level:</span>
                    <span className={`text-sm font-medium px-2 py-1 rounded ${
                      selectedWard.risk_level === 'low' ? 'bg-green-100 text-green-800' :
                      selectedWard.risk_level === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                      selectedWard.risk_level === 'high' ? 'bg-red-100 text-red-800' :
                      'bg-red-900 text-white'
                    }`}>
                      {selectedWard.risk_level?.toUpperCase() || 'UNKNOWN'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
