import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import apiService from '../services/api';
import { useTheme } from '../context/ThemeContext';

// Fix for default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const Legend = () => {
  const map = useMap();
  const { theme } = useTheme();

  useEffect(() => {
    const legend = L.control({ position: 'bottomright' });

    legend.onAdd = () => {
      const div = L.DomUtil.create('div', 'info legend');
      const grades = ['low', 'moderate', 'high', 'critical'];
      const colors = ['#10b981', '#f59e0b', '#ef4444', '#7f1d1d'];
      const labels = ['Low', 'Moderate', 'High', 'Critical'];

      let labelsHtml = `<div class="bg-white/90 dark:bg-slate-950/90 backdrop-blur-sm p-3 rounded-lg shadow-lg border border-slate-200 dark:border-slate-800">`;
      labelsHtml += `<h4 class="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2 uppercase">Risk Levels</h4>`;

      for (let i = 0; i < grades.length; i++) {
        labelsHtml +=
          '<div class="flex items-center mb-1">' +
          '<i style="background:' + colors[i] + '; width: 12px; height: 12px; display: inline-block; margin-right: 8px; border-radius: 2px;"></i> ' +
          '<span class="text-xs text-slate-600 dark:text-slate-300">' + labels[i] + '</span>' +
          '</div>';
      }
      labelsHtml += '</div>';
      div.innerHTML = labelsHtml;
      return div;
    };

    legend.addTo(map);
    return () => legend.remove();
  }, [map, theme]);

  return null;
};

const MalariaMap = ({ predictions, wards, selectedWard, onWardSelect }) => {
  const { theme } = useTheme();
  const [geoJsonData, setGeoJsonData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const predictionsRef = useRef(predictions);
  const selectedWardRef = useRef(selectedWard);

  // Update ref whenever predictions change
  useEffect(() => {
    predictionsRef.current = predictions;
  }, [predictions]);

  // Update ref whenever selectedWard changes
  useEffect(() => {
    selectedWardRef.current = selectedWard;
  }, [selectedWard]);

  useEffect(() => {
    const fetchWardData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch ward data from backend API
        const wardData = await apiService.getWards();

        // Convert ward data to GeoJSON format
        const geoJson = {
          type: 'FeatureCollection',
          features: wardData.map(ward => ({
            type: 'Feature',
            properties: ward.properties || ward,
            geometry: ward.geometry || {
              type: 'Polygon',
              coordinates: [generateWardPolygon(ward)]
            }
          }))
        };

        setGeoJsonData(geoJson);
      } catch (err) {
        console.error('Failed to fetch ward data:', err);
        setError('Failed to load ward data');
      } finally {
        setLoading(false);
      }
    };

    fetchWardData();
  }, []);

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'low': return '#10b981';
      case 'moderate': return '#f59e0b';
      case 'high': return '#ef4444';
      case 'critical': return '#7f1d1d';
      default: return '#cbd5e1';
    }
  };

  const style = (feature) => {
    const wardId = feature.properties.ward_id;
    const prediction = predictions.find(p => p.ward_id === wardId);
    const riskLevel = prediction ? prediction.risk_level : 'unknown';
    const isSelected = selectedWard?.ward_id === wardId;

    if (isSelected) {
      return {
        fillColor: getRiskColor(riskLevel),
        weight: 3,
        opacity: 1,
        color: '#0ea5e9', // Brand color for selection
        dashArray: '',
        fillOpacity: 0.8
      };
    }

    return {
      fillColor: getRiskColor(riskLevel),
      weight: 2,
      opacity: 1,
      color: 'white',
      dashArray: '3',
      fillOpacity: 0.6
    };
  };

  const onEachFeature = (feature, layer) => {
    const wardId = feature.properties.ward_id;
    // Use ref to get latest predictions
    const prediction = predictionsRef.current.find(p => p.ward_id === wardId);

    // Debugging log
    if (!prediction) {
      console.log(`[MalariaMap] No prediction found for ward ${wardId}. Available predictions:`, predictionsRef.current.length);
      if (predictionsRef.current.length > 0) {
        console.log('[MalariaMap] Sample prediction ID:', predictionsRef.current[0].ward_id);
      }
    } else {
      // console.log(`[MalariaMap] Found prediction for ${wardId}:`, prediction);
    }

    const tooltipContent = `
      <div class="p-2">
        <h3 class="font-bold text-slate-800">${feature.properties.ward_name || 'Unknown Ward'}</h3>
        <p class="text-xs text-slate-500 mb-1">ID: ${wardId}</p>
        <div class="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mt-2">
          <span class="text-slate-500">Predicted Cases:</span>
          <span class="font-semibold text-slate-800">${prediction?.prediction?.toFixed(1) || 'N/A'}</span>
          <span class="text-slate-500">Risk Level:</span>
          <span class="font-bold uppercase ${prediction?.risk_level === 'low' ? 'text-green-600' :
        prediction?.risk_level === 'moderate' ? 'text-amber-600' :
          prediction?.risk_level === 'high' ? 'text-red-600' :
            'text-red-900'
      }">${prediction?.risk_level || 'Unknown'}</span>
        </div>
      </div>
    `;

    layer.bindTooltip(tooltipContent, {
      permanent: false,
      direction: 'top',
      className: 'glass-tooltip'
    });

    layer.on({
      mouseover: (e) => {
        const layer = e.target;
        layer.setStyle({
          weight: 3,
          color: '#0ea5e9',
          dashArray: '',
          fillOpacity: 0.8
        });
        layer.bringToFront();
      },
      mouseout: (e) => {
        const layer = e.target;
        const currentPredictions = predictionsRef.current;
        const prediction = currentPredictions.find(p => p.ward_id === wardId);
        const riskLevel = prediction ? prediction.risk_level : 'unknown';

        // Check if this ward is currently selected using the ref
        const isSelected = selectedWardRef.current?.ward_id === wardId;

        if (isSelected) {
          layer.setStyle({
            fillColor: getRiskColor(riskLevel),
            weight: 3,
            opacity: 1,
            color: '#0ea5e9',
            dashArray: '',
            fillOpacity: 0.8
          });
        } else {
          layer.setStyle({
            fillColor: getRiskColor(riskLevel),
            weight: 2,
            opacity: 1,
            color: 'white',
            dashArray: '3',
            fillOpacity: 0.6
          });
        }
      },
      click: () => {
        const currentPredictions = predictionsRef.current;
        const prediction = currentPredictions.find(p => p.ward_id === wardId);

        onWardSelect({
          ...feature.properties,
          ...(prediction || {
            prediction: 0,
            risk_level: 'unknown',
            confidence: 0
          })
        });
      }
    });
  };

  // Generate a simple polygon around ward center
  const generateWardPolygon = (ward) => {
    const lat = ward.latitude || 12.9716;
    const lng = ward.longitude || 77.5946;

    // Create a small rectangle around the ward center
    // Approximately 500m x 500m at Bengaluru latitude
    const size = 0.0045; // degrees (~500m)

    return [
      [lng - size, lat - size],
      [lng + size, lat - size],
      [lng + size, lat + size],
      [lng - size, lat + size],
      [lng - size, lat - size] // Close the polygon
    ];
  };

  if (loading) {
    return (
      <div className="h-full w-full rounded-2xl overflow-hidden shadow-inner border border-slate-200 relative z-0 flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-sm text-slate-600">Loading ward data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full w-full rounded-2xl overflow-hidden shadow-inner border border-slate-200 relative z-0 flex items-center justify-center bg-red-50">
        <div className="text-center">
          <p className="text-sm text-red-600 mb-2">Failed to load map data</p>
          <p className="text-xs text-slate-500">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full rounded-2xl overflow-hidden shadow-inner border border-slate-200 dark:border-slate-800 relative z-0">
      <MapContainer
        center={[12.9716, 77.5946]}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url={theme === 'dark'
            ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          }
        />
        {geoJsonData && (
          <GeoJSON
            key={predictions.length}
            data={geoJsonData}
            style={style}
            onEachFeature={onEachFeature}
          />
        )}
        <Legend />
      </MapContainer>
    </div>
  );
};

export default MalariaMap;
