import React, { useState } from 'react';
import { ChevronUpIcon, ChevronDownIcon, FunnelIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const PredictionsTable = ({ predictions, selectedWard, onWardSelect }) => {
  const [sortConfig, setSortConfig] = useState({ key: 'prediction', direction: 'desc' });
  const [filterText, setFilterText] = useState('');

  const sortedPredictions = [...(predictions || [])].sort((a, b) => {
    if (a[sortConfig.key] < b[sortConfig.key]) {
      return sortConfig.direction === 'asc' ? -1 : 1;
    }
    if (a[sortConfig.key] > b[sortConfig.key]) {
      return sortConfig.direction === 'asc' ? 1 : -1;
    }
    return 0;
  });

  const filteredPredictions = sortedPredictions.filter(p =>
    (p.ward_name || '').toLowerCase().includes(filterText.toLowerCase())
  );

  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getRiskBadgeColor = (level) => {
    switch (level) {
      case 'low': return 'bg-green-100 text-green-700 border-green-200';
      case 'moderate': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'high': return 'bg-red-100 text-red-700 border-red-200';
      case 'critical': return 'bg-red-900 text-white border-red-800';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 flex flex-col sm:flex-row gap-3 justify-between items-center">
        <div className="relative w-full sm:w-64">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <MagnifyingGlassIcon className="h-4 w-4 text-slate-400" />
          </div>
          <input
            type="text"
            name="search"
            autoComplete="off"
            placeholder="Search wards..."
            className="pl-9 pr-4 py-2 w-full text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all text-slate-900 dark:text-slate-100 placeholder-slate-400"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
          />
        </div>

        <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400">
          <FunnelIcon className="w-4 h-4" />
          <span>{filteredPredictions.length} wards found</span>
        </div>
      </div>

      {/* Table Header */}
      <div className="overflow-x-auto custom-scrollbar flex-grow">
        <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800">
          <thead className="bg-slate-50 dark:bg-slate-950 sticky top-0 z-10">
            <tr>
              {[
                { key: 'ward_name', label: 'Ward Name' },
                { key: 'prediction', label: 'Predicted Cases' },
                { key: 'risk_level', label: 'Risk Level' },
                { key: 'confidence', label: 'Confidence' }
              ].map((header) => (
                <th
                  key={header.key}
                  className="px-6 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  onClick={() => requestSort(header.key)}
                >
                  <div className="flex items-center space-x-1">
                    <span>{header.label}</span>
                    {sortConfig.key === header.key && (
                      sortConfig.direction === 'asc'
                        ? <ChevronUpIcon className="w-3 h-3 text-brand-500" />
                        : <ChevronDownIcon className="w-3 h-3 text-brand-500" />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white/50 dark:bg-slate-950/30 divide-y divide-slate-50 dark:divide-slate-800/50">
            {filteredPredictions.map((ward) => (
              <tr
                key={ward.ward_id}
                onClick={() => onWardSelect(ward)}
                className={`
                  cursor-pointer transition-all duration-200 hover:bg-brand-50/50 dark:hover:bg-brand-900/20
                  ${selectedWard?.ward_id === ward.ward_id ? 'bg-brand-50 dark:bg-brand-900/30 ring-1 ring-inset ring-brand-200 dark:ring-brand-800' : ''}
                `}
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{ward.ward_name}</div>
                  <div className="text-xs text-slate-400">ID: {ward.ward_id}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    {ward.prediction?.toFixed(2)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border ${getRiskBadgeColor(ward.risk_level)}`}>
                    {ward.risk_level?.toUpperCase()}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="w-full max-w-[100px]">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-500 dark:text-slate-400">{ward.confidence || '0%'}</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5">
                      <div
                        className="bg-brand-500 h-1.5 rounded-full"
                        style={{ width: ward.confidence || '0%' }}
                      ></div>
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PredictionsTable;
