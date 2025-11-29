import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import * as d3Geo from 'd3-geo';

const MalariaMap = ({ predictions, wards, onWardSelect }) => {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);
  const [selectedWardId, setSelectedWardId] = useState(null);

  useEffect(() => {
    if (!svgRef.current || !wards.length) return;

    // Clear previous content
    d3.select(svgRef.current).selectAll('*').remove();

    // Set up dimensions
    const width = 800;
    const height = 600;
    const margin = { top: 20, right: 20, bottom: 20, left: 20 };

    // Create SVG
    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', [0, 0, width, height]);

    // Create tooltip
    const tooltip = d3.select(tooltipRef.current)
      .style('opacity', 0)
      .style('position', 'absolute')
      .style('pointer-events', 'none');

    // Set up color scale for risk levels
    const colorScale = d3.scaleOrdinal()
      .domain(['low', 'moderate', 'high', 'critical'])
      .range(['#10b981', '#f59e0b', '#ef4444', '#7c2d12']);

    // Create projection for Bengaluru area
    const projection = d3Geo.geoMercator()
      .center([77.6, 12.97]) // Center on Bengaluru
      .scale(80000) // Scale for ward-level detail
      .translate([width / 2, height / 2]);

    const path = d3Geo.geoPath().projection(projection);

    // Create a map from predictions for quick lookup
    const predictionMap = {};
    predictions.forEach(pred => {
      predictionMap[pred.ward_id] = pred;
    });

    // Draw wards
    const wardGroup = svg.append('g')
      .attr('class', 'wards');

    // Since we don't have real GeoJSON polygons, create mock rectangles for each ward
    const wardSpacing = 60;
    const wardsPerRow = Math.ceil(Math.sqrt(wards.length));
    const startX = 100;
    const startY = 100;

    wards.forEach((ward, index) => {
      const row = Math.floor(index / wardsPerRow);
      const col = index % wardsPerRow;

      const x = startX + col * wardSpacing;
      const y = startY + row * wardSpacing;

      // Get prediction data for this ward
      const prediction = predictionMap[ward.ward_id];

      // Create ward rectangle
      const wardRect = wardGroup.append('rect')
        .attr('x', x)
        .attr('y', y)
        .attr('width', 40)
        .attr('height', 30)
        .attr('fill', prediction ? colorScale(prediction.risk_level) : '#e5e7eb')
        .attr('stroke', selectedWardId === ward.ward_id ? '#2563eb' : '#ffffff')
        .attr('stroke-width', selectedWardId === ward.ward_id ? 3 : 1)
        .attr('rx', 4)
        .style('cursor', 'pointer')
        .on('click', () => {
          const wardData = {
            ...ward,
            ...prediction
          };
          setSelectedWardId(ward.ward_id);
          onWardSelect(wardData);
        })
        .on('mouseover', function(event) {
          d3.select(this)
            .attr('stroke', '#2563eb')
            .attr('stroke-width', 2);

          const wardData = {
            ...ward,
            ...prediction
          };

          tooltip.transition()
            .duration(200)
            .style('opacity', 1);

          tooltip.html(`
            <div class="font-semibold">${ward.ward_name}</div>
            <div class="text-sm">Ward ID: ${ward.ward_id}</div>
            <div class="text-sm">Population: ${ward.population_density?.toLocaleString() || 'N/A'}</div>
            <div class="text-sm">Predicted Cases: ${prediction?.prediction?.toFixed(2) || 'N/A'}</div>
            <div class="text-sm">Risk Level: <span class="${
              prediction?.risk_level === 'low' ? 'text-green-600' :
              prediction?.risk_level === 'moderate' ? 'text-yellow-600' :
              prediction?.risk_level === 'high' ? 'text-red-600' :
              'text-red-900'
            } font-medium">${prediction?.risk_level?.toUpperCase() || 'UNKNOWN'}</span></div>
            <div class="text-sm">Confidence: ${prediction?.confidence || 'N/A'}</div>
          `)
          .style('left', (event.pageX + 10) + 'px')
          .style('top', (event.pageY - 10) + 'px');
        })
        .on('mouseout', function() {
          if (selectedWardId !== ward.ward_id) {
            d3.select(this)
              .attr('stroke', '#ffffff')
              .attr('stroke-width', 1);
          }

          tooltip.transition()
            .duration(500)
            .style('opacity', 0);
        });

      // Add ward label
      wardGroup.append('text')
        .attr('x', x + 20)
        .attr('y', y + 20)
        .attr('text-anchor', 'middle')
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .attr('fill', '#ffffff')
        .attr('pointer-events', 'none')
        .text(ward.ward_id.replace('B', ''));

      // Add prediction value if available
      if (prediction) {
        wardGroup.append('text')
          .attr('x', x + 20)
          .attr('y', y + 35)
          .attr('text-anchor', 'middle')
          .attr('font-size', '8px')
          .attr('fill', '#ffffff')
          .attr('pointer-events', 'none')
          .text(prediction.prediction.toFixed(1));
      }
    });

    // Add legend
    const legend = svg.append('g')
      .attr('class', 'legend')
      .attr('transform', `translate(${width - 150}, 30)`);

    const legendData = [
      { label: 'Low Risk', color: '#10b981' },
      { label: 'Moderate Risk', color: '#f59e0b' },
      { label: 'High Risk', color: '#ef4444' },
      { label: 'Critical Risk', color: '#7c2d12' }
    ];

    legend.selectAll('rect')
      .data(legendData)
      .enter()
      .append('rect')
      .attr('x', 0)
      .attr('y', (d, i) => i * 20)
      .attr('width', 15)
      .attr('height', 15)
      .attr('fill', d => d.color)
      .attr('rx', 2);

    legend.selectAll('text')
      .data(legendData)
      .enter()
      .append('text')
      .attr('x', 20)
      .attr('y', (d, i) => i * 20 + 12)
      .attr('font-size', '12px')
      .attr('fill', '#374151')
      .text(d => d.label);

    // Add title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', 25)
      .attr('text-anchor', 'middle')
      .attr('font-size', '16px')
      .attr('font-weight', 'bold')
      .attr('fill', '#1f2937')
      .text('Bengaluru Ward Malaria Risk Map');

    // Add subtitle
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', 45)
      .attr('text-anchor', 'middle')
      .attr('font-size', '12px')
      .attr('fill', '#6b7280')
      .text('AI-Predicted Malaria Cases (1-week ahead)');

  }, [predictions, wards, selectedWardId]);

  const handleWardClick = (wardId) => {
    setSelectedWardId(wardId);
  };

  return (
    <div className="relative w-full h-full">
      <svg ref={svgRef} className="w-full h-full"></svg>
      <div ref={tooltipRef} className="tooltip"></div>

      {/* Instructions */}
      <div className="absolute bottom-4 left-4 bg-white bg-opacity-90 p-3 rounded-lg shadow-sm max-w-xs">
        <h4 className="text-sm font-semibold text-gray-800 mb-1">How to use:</h4>
        <ul className="text-xs text-gray-600 space-y-1">
          <li>• Click on any ward to view details</li>
          <li>• Hover for prediction information</li>
          <li>• Colors indicate malaria risk levels</li>
          <li>• Numbers show predicted cases</li>
        </ul>
      </div>
    </div>
  );
};

export default MalariaMap;
