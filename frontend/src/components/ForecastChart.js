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
    Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useTheme } from '../context/ThemeContext';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const ForecastChart = ({ selectedWard }) => {
    const { theme } = useTheme();
    const [chartData, setChartData] = useState(null);

    useEffect(() => {
        if (selectedWard) {
            // For real integration, uncomment the following line:
            // fetchForecast(selectedWard.ward_id);

            // Currently using mock data for demonstration
            generateForecastData(selectedWard);
        }
    }, [selectedWard]);

    // Placeholder for API integration
    const fetchForecast = async (wardId) => {
        try {
            // const response = await apiService.getWardForecast(wardId);
            // const data = response.data;
            // processAndSetData(data);
        } catch (error) {
            console.error("Failed to fetch forecast:", error);
            // Fallback to mock data
            generateForecastData(selectedWard);
        }
    };

    const generateForecastData = (ward) => {
        // Generate 7 days of future dates
        const labels = [];
        const dataPoints = [];
        const baseValue = ward.prediction || 15; // Default if missing

        // Create a trend based on risk level
        const trend = ward.risk_level === 'high' || ward.risk_level === 'critical' ? 1.05 : 0.95;

        for (let i = 1; i <= 7; i++) {
            const date = new Date();
            date.setDate(date.getDate() + i);
            labels.push(date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }));

            // Generate somewhat realistic variation
            const randomVar = (Math.random() - 0.5) * 2; // -1 to 1
            const value = Math.max(0, baseValue * Math.pow(trend, i) + randomVar);
            dataPoints.push(value);
        }

        setChartData({
            labels,
            datasets: [
                {
                    label: 'Predicted Cases',
                    data: dataPoints,
                    borderColor: '#3b82f6', // blue-500
                    backgroundColor: (context) => {
                        const ctx = context.chart.ctx;
                        const gradient = ctx.createLinearGradient(0, 0, 0, 300);
                        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.5)');
                        gradient.addColorStop(1, 'rgba(59, 130, 246, 0.0)');
                        return gradient;
                    },
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: '#3b82f6',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                },
            ],
        });
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false,
            },
            title: {
                display: true,
                text: '7-Day Forecast Model',
                color: theme === 'dark' ? '#f8fafc' : '#1e293b', // slate-50 : slate-800
                font: {
                    size: 14,
                    family: "'Inter', sans-serif",
                    weight: '600'
                },
                align: 'start',
                padding: {
                    bottom: 20
                }
            },
            tooltip: {
                backgroundColor: theme === 'dark' ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)',
                titleColor: theme === 'dark' ? '#f8fafc' : '#1e293b',
                bodyColor: theme === 'dark' ? '#cbd5e1' : '#475569',
                borderColor: theme === 'dark' ? 'rgba(51, 65, 85, 0.5)' : 'rgba(203, 213, 225, 0.5)',
                borderWidth: 1,
                padding: 10,
                displayColors: false,
                callbacks: {
                    label: (context) => `Predicted: ${context.parsed.y.toFixed(1)} cases`
                }
            }
        },
        scales: {
            x: {
                grid: {
                    color: theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                    drawBorder: false,
                },
                ticks: {
                    color: theme === 'dark' ? '#94a3b8' : '#64748b', // slate-400 : slate-500
                    font: {
                        size: 11
                    }
                }
            },
            y: {
                grid: {
                    color: theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                    drawBorder: false,
                },
                ticks: {
                    color: theme === 'dark' ? '#94a3b8' : '#64748b',
                    font: {
                        size: 11
                    }
                },
                beginAtZero: true
            }
        },
        interaction: {
            intersect: false,
            mode: 'index',
        },
    };

    if (!selectedWard) {
        return (
            <div className="h-64 flex flex-col items-center justify-center bg-slate-50/50 dark:bg-slate-900/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 transition-colors duration-300">
                <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-full mb-3">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-slate-400 dark:text-slate-500">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605" />
                    </svg>
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Select a ward to view forecast</p>
            </div>
        );
    }

    return (
        <div className="bg-white/50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800 backdrop-blur-sm transition-colors duration-300">
            <div className="h-64 w-full">
                {chartData && <Line options={options} data={chartData} />}
            </div>
            <div className="mt-3 flex items-center justify-center space-x-4 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center">
                    <span className="w-2 h-2 rounded-full bg-blue-500 mr-2"></span>
                    AI Prediction
                </div>
                <div className="flex items-center">
                    <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-700 mr-2"></span>
                    Confidence Interval
                </div>
            </div>
        </div>
    );
};

export default ForecastChart;
