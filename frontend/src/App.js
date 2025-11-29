import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Dashboard from './components/Dashboard';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorMessage from './components/ErrorMessage';

function App() {
  const [data, setData] = useState({
    predictions: [],
    wards: [],
    weather: null,
    hospitalAdmissions: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch data from all API endpoints
      const [predictionsRes, wardsRes, weatherRes, admissionsRes] = await Promise.allSettled([
        axios.get('/api/predictions/latest'),
        axios.get('/api/wards'),
        axios.get('/api/weather/current'),
        axios.get('/api/hospital-admissions?limit=100')
      ]);

      const newData = {};

      // Handle predictions
      if (predictionsRes.status === 'fulfilled') {
        newData.predictions = predictionsRes.value.data.data || [];
      } else {
        console.warn('Failed to fetch predictions:', predictionsRes.reason);
        newData.predictions = [];
      }

      // Handle wards
      if (wardsRes.status === 'fulfilled') {
        newData.wards = wardsRes.value.data.data || [];
      } else {
        console.warn('Failed to fetch wards:', wardsRes.reason);
        newData.wards = [];
      }

      // Handle weather
      if (weatherRes.status === 'fulfilled') {
        newData.weather = weatherRes.value.data.data;
      } else {
        console.warn('Failed to fetch weather:', weatherRes.reason);
        newData.weather = null;
      }

      // Handle hospital admissions
      if (admissionsRes.status === 'fulfilled') {
        newData.hospitalAdmissions = admissionsRes.value.data.data || [];
      } else {
        console.warn('Failed to fetch hospital admissions:', admissionsRes.reason);
        newData.hospitalAdmissions = [];
      }

      setData(newData);

    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load dashboard data. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const refreshData = () => {
    fetchAllData();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <ErrorMessage
          message={error}
          onRetry={refreshData}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Dashboard
        data={data}
        onRefresh={refreshData}
      />
    </div>
  );
}

export default App;
