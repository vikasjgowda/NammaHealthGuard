import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import Register from './components/Register';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorMessage from './components/ErrorMessage';
import apiService from './services/api';
import { ThemeProvider } from './context/ThemeContext';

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

function App() {
  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('login'); // 'login' or 'register'

  // Dashboard data state
  const [data, setData] = useState({
    predictions: [],
    wards: [],
    weather: null
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check authentication on app load
  useEffect(() => {
    const token = getAuthToken();
    const savedUser = getUser();

    if (token && savedUser) {
      setUser(savedUser);
      setIsAuthenticated(true);
      fetchAllData();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch data from all API endpoints
      const [predictionsRes, wardsRes, weatherRes] = await Promise.allSettled([
        apiService.getLatestPredictions(),
        apiService.getWards(),
        apiService.getCurrentWeather()
      ]);

      const newData = {};

      // Handle predictions
      if (predictionsRes.status === 'fulfilled') {
        newData.predictions = predictionsRes.value || [];
      } else {
        console.warn('Failed to fetch predictions:', predictionsRes.reason);
        newData.predictions = [];
      }

      // Handle wards
      if (wardsRes.status === 'fulfilled') {
        newData.wards = wardsRes.value || [];
      } else {
        console.warn('Failed to fetch wards:', wardsRes.reason);
        newData.wards = [];
      }

      // Handle weather
      if (weatherRes.status === 'fulfilled') {
        newData.weather = weatherRes.value;
      } else {
        console.warn('Failed to fetch weather:', weatherRes.reason);
        newData.weather = null;
      }

      setData(newData);

    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load dashboard data. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
    fetchAllData();
  };

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    setIsAuthenticated(false);
    setData({
      predictions: [],
      wards: [],
      weather: null
    });
    setCurrentView('login');
  };

  const refreshData = () => {
    fetchAllData();
  };

  const switchToRegister = () => {
    setCurrentView('register');
  };

  const switchToLogin = () => {
    setCurrentView('login');
  };

  // Show loading spinner during initial load
  if (loading && !isAuthenticated) {
    return (
      <ThemeProvider>
        <div className="min-h-screen bg-gray-50 dark:bg-dark-bg flex items-center justify-center">
          <LoadingSpinner />
        </div>
      </ThemeProvider>
    );
  }

  // Show authentication views if not authenticated
  if (!isAuthenticated) {
    return (
      <ThemeProvider>
        {currentView === 'login' ? (
          <Login
            onLogin={handleLogin}
            onSwitchToRegister={switchToRegister}
          />
        ) : (
          <Register
            onRegister={handleLogin}
            onSwitchToLogin={switchToLogin}
          />
        )}
      </ThemeProvider>
    );
  }

  // Show dashboard if authenticated
  return (
    <ThemeProvider>
      <div className="min-h-screen bg-gray-50 dark:bg-dark-bg transition-colors duration-300">
        <Dashboard
          data={data}
          onRefresh={refreshData}
          user={user}
          onLogout={handleLogout}
        />
      </div>
    </ThemeProvider>
  );
}

export default App;
