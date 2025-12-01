import React, { useEffect, useState } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import apiService from '../services/api';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

const ForecastChart = ({ selectedWard }) => {
    const [forecastData, setForecastData] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (selectedWard) {
            fetchForecast(selectedWard.ward_id);
        }
    }, [selectedWard]);

    const fetchForecast = async (wardId) => {
        setLoading(true);
        try {
            // We need to add this method to apiService first, but for now we can fetch directly or mock
            // Assuming apiService.getForecast exists or we use axios directly
            const response = await fetch(`http://localhost:3001/api/predictions/forecast/${wardId}`);
            const result = await response.json();

            if (result.success) {
                setForecastData(result.data);
            }
        } catch (error) {
            console.error('Error fetching forecast:', error);
        } finally {
            setLoading(false);
        }
    };

    if (!selectedWard) {
        return (
            <div className="h-64 flex items-center justify-center bg-slate-50 rounded-lg border border-slate-200 border-dashed">
                <p className="text-slate-400 text-sm">Select a ward to view forecast</p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="h-64 flex items-center justify-center bg-slate-50 rounded-lg">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!forecastData) return null;

    const options = {
        responsive: true,
        plugins: {
            legend: {
                position: 'top',
            },
            title: {
                display: true,
                text: `Malaria Cases Forecast - ${selectedWard.ward_name}`,
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                title: {
                    display: true,
                    text: 'Predicted Cases'
                }
            }
        }
    };

    const data = {
        labels: forecastData.map(d => {
            const date = new Date(d.date);
            return `${date.getDate()}/${date.getMonth() + 1}`;
        }),
        datasets: [
            {
                label: 'Predicted Cases',
                data: forecastData.map(d => d.cases),
                borderColor: 'rgb(59, 130, 246)',
                backgroundColor: 'rgba(59, 130, 246, 0.5)',
                tension: 0.4,
                segment: {
                    borderDash: ctx => ctx.p0DataIndex >= 8 ? [6, 6] : undefined, // Dashed line for forecast
                }
            },
        ],
    };

    return (
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
            <Line options={options} data={data} />
            <div className="mt-2 text-xs text-slate-500 text-center">
                <span className="inline-block w-4 h-0.5 bg-blue-500 mr-1 align-middle"></span> Historical
                <span className="inline-block w-4 h-0.5 border-t border-dashed border-blue-500 mx-2 align-middle"></span> Forecast
            </div>
        </div>
    );
};

export default ForecastChart;
