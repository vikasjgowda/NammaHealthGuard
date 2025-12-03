import React, { useState, useEffect } from 'react';
import MalariaMap from './MalariaMap';
import StatsCards from './StatsCards';
import WeatherWidget from './WeatherWidget';
import PredictionsTable from './PredictionsTable';
import ForecastChart from './ForecastChart';
import ThemeToggle from './ThemeToggle';
import { ArrowPathIcon, MapPinIcon, CloudIcon, ChartBarIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';

const Dashboard = ({ data, onRefresh, user, onLogout }) => {
  const [selectedWard, setSelectedWard] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setTimeout(() => setRefreshing(false), 1000);
  };

  const handleWardSelect = (ward) => {
    setSelectedWard(ward);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 pb-12 transition-colors duration-300">
      {/* Floating Header */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/80 dark:bg-slate-950/80 backdrop-blur-md shadow-lg py-3' : 'bg-transparent py-6'
        }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <div className="relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-brand-600 to-accent-600 rounded-xl blur opacity-30 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative w-12 h-12 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center shadow-lg transition-colors duration-300">
                  <ShieldCheckIcon className="w-7 h-7 text-brand-600 dark:text-brand-400" />
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-brand-700 to-accent-700 dark:from-brand-400 dark:to-accent-400 bg-clip-text text-transparent font-display">
                  NammaHealthGuard
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                  AI-Powered Malaria Surveillance
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="hidden md:flex items-center space-x-2 text-sm text-slate-600 dark:text-slate-300 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm px-4 py-1.5 rounded-full border border-white/20 dark:border-slate-700 shadow-sm transition-colors duration-300">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                </span>
                <span className="font-medium">Live System</span>
              </div>

              <ThemeToggle />

              {/* User Info */}
              <div className="hidden md:flex items-center space-x-3 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/20 dark:border-slate-700 shadow-sm transition-colors duration-300">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-gradient-to-r from-brand-500 to-accent-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                    {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{user?.full_name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">{user?.role?.replace('_', ' ')}</div>
                  </div>
                </div>
                <button
                  onClick={onLogout}
                  className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 text-sm font-medium px-3 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Logout
                </button>
              </div>

              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className={`
                  relative overflow-hidden group bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200
                  font-medium py-2.5 px-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm
                  hover:shadow-md transition-all duration-200 flex items-center space-x-2
                  disabled:opacity-70 disabled:cursor-not-allowed
                `}
              >
                <ArrowPathIcon className={`w-4 h-4 ${refreshing ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
                <span>{refreshing ? 'Updating...' : 'Refresh Data'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 space-y-8">
        {/* Stats Overview */}
        <div className="animate-fade-in">
          <StatsCards data={data} />
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Map (2/3 width on large screens) */}
          <div className="lg:col-span-2 space-y-8">
            {/* Malaria Risk Map */}
            <div className="glass-panel overflow-hidden animate-slide-up" style={{ animationDelay: '0.1s' }}>
              <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white/40 dark:bg-slate-950/40">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-brand-50 dark:bg-brand-900/30 rounded-lg flex items-center justify-center text-brand-600 dark:text-brand-400">
                    <MapPinIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Risk Heatmap</h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Geospatial risk distribution</p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  {['Low', 'Moderate', 'High', 'Critical'].map((level) => (
                    <div key={level} className="flex items-center space-x-1.5 px-2 py-1 rounded-md bg-white/50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-600 text-xs">
                      <div className={`w-2 h-2 rounded-full bg-risk-${level.toLowerCase()}`}></div>
                      <span className="text-slate-600 dark:text-slate-300 font-medium">{level}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="p-1">
                <div className="map-container rounded-xl overflow-hidden">
                  <MalariaMap
                    predictions={data.predictions}
                    wards={data.wards}
                    selectedWard={selectedWard}
                    onWardSelect={handleWardSelect}
                  />
                </div>
              </div>
            </div>

            {/* Predictions Table */}
            <div className="glass-panel overflow-hidden animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 bg-white/40 dark:bg-slate-950/40">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-accent-50 dark:bg-accent-900/30 rounded-lg flex items-center justify-center text-accent-600 dark:text-accent-400">
                    <ChartBarIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Ward Analytics</h3>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Detailed predictions & confidence scores</p>
                  </div>
                </div>
              </div>
              <div className="p-0">
                <PredictionsTable
                  predictions={data.predictions}
                  selectedWard={selectedWard}
                  onWardSelect={handleWardSelect}
                />
              </div>
            </div>
          </div>

          {/* Right Column - Sidebar (1/3 width on large screens) */}
          <div className="space-y-6 animate-slide-up" style={{ animationDelay: '0.3s' }}>
            {/* Weather Widget */}
            <div className="glass-panel overflow-hidden relative group">
              <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-gradient-to-br from-brand-400 to-accent-400 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity duration-500"></div>
              <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 bg-white/40 dark:bg-slate-950/40 relative z-10">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-orange-50 dark:bg-orange-900/30 rounded-lg flex items-center justify-center text-orange-500 dark:text-orange-400">
                    <CloudIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Weather Impact</h3>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Environmental factors</p>
                  </div>
                </div>
              </div>
              <div className="p-6 relative z-10">
                <WeatherWidget weather={data.weather} />
              </div>
            </div>

            {/* Ward Details (when selected) */}
            {selectedWard ? (
              <div className="glass-panel overflow-hidden border-l-4 border-l-brand-500 animate-fade-in">
                <div className="bg-gradient-to-r from-brand-50 to-transparent dark:from-brand-900/20 px-6 py-5 border-b border-slate-100 dark:border-slate-800/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{selectedWard.ward_name}</h3>
                      <p className="text-brand-600 dark:text-brand-400 text-sm font-medium">Ward ID: {selectedWard.ward_id}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${selectedWard.risk_level === 'low' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      selectedWard.risk_level === 'moderate' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                        selectedWard.risk_level === 'high' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                          'bg-red-900 text-white dark:bg-red-900/50'
                      }`}>
                      {selectedWard.risk_level} Risk
                    </span>
                  </div>
                </div>
                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-100 dark:border-slate-700">
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wide mb-1">Population</div>
                      <div className="text-lg font-bold text-slate-800 dark:text-slate-100">{selectedWard.population_density?.toLocaleString() || 'N/A'}</div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-100 dark:border-slate-700">
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wide mb-1">Elevation</div>
                      <div className="text-lg font-bold text-slate-800 dark:text-slate-100">{selectedWard.elevation || 'N/A'}m</div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-slate-50 to-white dark:from-slate-800 dark:to-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm">
                    <div className="flex justify-between items-end mb-2">
                      <div className="text-sm text-slate-600 dark:text-slate-300 font-medium">Predicted Cases</div>
                      <div className="text-3xl font-bold text-brand-600 dark:text-brand-400">
                        {selectedWard.prediction?.toFixed(2) || 'N/A'}
                      </div>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 mb-2">
                      <div
                        className={`h-2 rounded-full ${selectedWard.risk_level === 'low' ? 'bg-green-500' :
                          selectedWard.risk_level === 'moderate' ? 'bg-amber-500' :
                            'bg-red-500'
                          }`}
                        style={{ width: `${Math.min((selectedWard.prediction / 20) * 100, 100)}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>0</span>
                      <span>10</span>
                      <span>20+</span>
                    </div>
                  </div>

                  {selectedWard.confidence && (
                    <div className="flex items-center justify-between bg-blue-50/50 dark:bg-blue-900/20 rounded-lg px-4 py-3 border border-blue-100 dark:border-blue-800/50">
                      <span className="text-sm text-blue-700 dark:text-blue-300 font-medium">AI Confidence Score</span>
                      <span className="text-sm font-bold text-blue-800 dark:text-blue-200">{selectedWard.confidence}</span>
                    </div>
                  )}

                  <div className="pt-2">
                    <ForecastChart selectedWard={selectedWard} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="glass-panel p-8 text-center border-dashed border-2 border-slate-300 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30">
                <MapPinIcon className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <h3 className="text-slate-900 dark:text-slate-100 font-medium">No Ward Selected</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Click on a ward in the map or table to view detailed analytics</p>
              </div>
            )}

            {/* Quick Tips */}
            <div className="glass-panel overflow-hidden bg-gradient-to-br from-brand-900 to-slate-900 text-white">
              <div className="p-6">
                <h3 className="font-bold text-lg mb-2 flex items-center">
                  <ShieldCheckIcon className="w-5 h-5 mr-2 text-brand-400" />
                  Prevention Tips
                </h3>
                <ul className="space-y-3 text-sm text-slate-300">
                  <li className="flex items-start">
                    <span className="mr-2 text-brand-400">•</span>
                    Eliminate standing water sources where mosquitoes breed.
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2 text-brand-400">•</span>
                    Use mosquito nets and repellents in high-risk zones.
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2 text-brand-400">•</span>
                    Conduct regular fumigation in critical wards.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
