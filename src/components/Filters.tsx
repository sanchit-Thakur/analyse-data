import React from 'react';
import { Calendar, MapPin, Tag } from 'lucide-react';

interface FiltersProps {
  startDate: string;
  endDate: string;
  selectedRegion: string;
  selectedCategory: string;
  categories: string[];
  regions: string[];
  onFilterChange: (filters: {
    startDate?: string;
    endDate?: string;
    region?: string;
    category?: string;
  }) => void;
}

export default function Filters({
  startDate,
  endDate,
  selectedRegion,
  selectedCategory,
  categories,
  regions,
  onFilterChange,
}: FiltersProps) {
  return (
    <div className="filter-container">
      {/* Start Date */}
      <div className="filter-group">
        <label>
          <Calendar size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
          Start Date
        </label>
        <input
          type="date"
          className="filter-date"
          value={startDate}
          onChange={(e) => onFilterChange({ startDate: e.target.value })}
        />
      </div>

      {/* End Date */}
      <div className="filter-group">
        <label>
          <Calendar size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
          End Date
        </label>
        <input
          type="date"
          className="filter-date"
          value={endDate}
          onChange={(e) => onFilterChange({ endDate: e.target.value })}
        />
      </div>

      {/* Region */}
      <div className="filter-group">
        <label>
          <MapPin size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
          Region
        </label>
        <select
          className="filter-select"
          value={selectedRegion}
          onChange={(e) => onFilterChange({ region: e.target.value })}
        >
          <option value="">All Regions</option>
          {regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {/* Product Category */}
      <div className="filter-group">
        <label>
          <Tag size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
          Category
        </label>
        <select
          className="filter-select"
          value={selectedCategory}
          onChange={(e) => onFilterChange({ category: e.target.value })}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Reset Button */}
      {(startDate || endDate || selectedRegion || selectedCategory) && (
        <button
          onClick={() => onFilterChange({ startDate: '', endDate: '', region: '', category: '' })}
          style={{
            alignSelf: 'flex-end',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-secondary)',
            padding: '0.5rem 1rem',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: 500,
            transition: 'var(--transition-smooth)',
            marginTop: 'auto'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
            e.currentTarget.style.color = '#ef4444';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
            e.currentTarget.style.borderColor = 'var(--border-color)';
            e.currentTarget.style.color = 'var(--text-secondary)';
          }}
        >
          Clear Filters
        </button>
      )}
    </div>
  );
}
