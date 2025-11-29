import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import wardData from '../data/bengaluru_wards.json';

// Fix for default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const Legend = () => {
  const map = useMap();

  useEffect(() => {
    const legend = L.control({ position: 'bottomright' });

    legend.onAdd = () => {
      const div = L.DomUtil.create('div', 'info legend');
      const grades = ['low', 'moderate', 'high', 'critical'];
      const colors = ['#10b981', '#f59e0b', '#ef4444', '#7f1d1d'];
      const labels = ['Low', 'Moderate', 'High', 'Critical'];

      let labelsHtml = '<div class="bg-white/90 backdrop-blur-sm p-3 rounded-lg shadow-lg border border-slate-200">';
      labelsHtml += '<h4 class="text-xs font-bold text-slate-700 mb-2 uppercase">Risk Levels</h4>';

      for (let i = 0; i < grades.length; i++) {
        labelsHtml +=
          '<div class="flex items-center mb-1">' +
          '<i style="background:' + colors[i] + '; width: 12px; height: 12px; display: inline-block; margin-right: 8px; border-radius: 2px;"></i> ' +
          '<span class="text-xs text-slate-600">' + labels[i] + '</span>' +
          '</div>';
      }
      labelsHtml += '</div>';
      div.innerHTML = labelsHtml;
      return div;
    };

    legend.addTo(map);
    return () => legend.remove();
  }, [map]);

  return null;
};

const MalariaMap = ({ predictions, wards, onWardSelect }) => {
  const [geoJsonData, setGeoJsonData] = useState(null);

  useEffect(() => {
    // In a real app, we might merge the GeoJSON with live data here
    // For now, we use the imported mock GeoJSON
    setGeoJsonData(wardData);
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
    const prediction = predictions.find(p => p.ward_id === wardId);

    const tooltipContent = `
      <div class="p-2">
        <h3 class="font-bold text-slate-800">${feature.properties.ward_name}</h3>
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
        // Reset style
        // We need to re-apply the original style function logic
        // But Leaflet's resetStyle requires the GeoJSON layer reference which is tricky here
        // So we manually reset to approximate defaults
        const prediction = predictions.find(p => p.ward_id === wardId);
        const riskLevel = prediction ? prediction.risk_level : 'unknown';

        layer.setStyle({
          fillColor: getRiskColor(riskLevel),
          weight: 2,
          color: 'white',
          dashArray: '3',
          fillOpacity: 0.6
        });
      },
      click: () => {
        if (prediction) {
          onWardSelect({
            ...feature.properties,
            ...prediction
          });
        }
      }
    });
  };

  return (
    <div className="h-full w-full rounded-2xl overflow-hidden shadow-inner border border-slate-200 relative z-0">
      <MapContainer
        center={[12.9716, 77.5946]}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        {geoJsonData && (
          <GeoJSON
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
