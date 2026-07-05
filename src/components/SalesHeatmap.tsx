import React, { useState } from 'react';

interface HeatmapCell {
  dayIndex: number;
  dayName: string;
  hour: number;
  revenue: number;
  count: number;
}

interface SalesHeatmapProps {
  data: HeatmapCell[];
  loading?: boolean;
}

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(val);
};

const formatHour = (hour: number) => {
  if (hour === 0) return '12 AM';
  if (hour === 12) return '12 PM';
  return hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
};

export default function SalesHeatmap({ data, loading = false }: SalesHeatmapProps) {
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  if (loading) {
    return (
      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
        <div className="skeleton" style={{ width: '180px', height: '18px', marginBottom: '1.5rem' }}></div>
        <div className="skeleton" style={{ width: '100%', height: '240px' }}></div>
      </div>
    );
  }

  // Find max revenue to scale the background colors
  const maxRevenue = data.reduce((max, cell) => (cell.revenue > max ? cell.revenue : max), 0) || 1;

  const handleMouseMove = (e: React.MouseEvent, cell: HeatmapCell) => {
    const cardEl = e.currentTarget.closest('.glass-card');
    if (cardEl) {
      const rect = cardEl.getBoundingClientRect();
      setTooltipPos({
        x: e.clientX - rect.left + 15,
        y: e.clientY - rect.top - 75
      });
    }
    setHoveredCell(cell);
  };

  const handleMouseLeave = () => {
    setHoveredCell(null);
  };

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
          Peak Sales Hours (Day of Week vs. Hour of Day)
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <span>Low Sales</span>
          <div style={{ 
            width: '60px', 
            height: '10px', 
            borderRadius: '4px',
            background: 'linear-gradient(to right, rgba(124, 58, 237, 0.05), rgba(124, 58, 237, 0.95))' 
          }}></div>
          <span>Peak Sales</span>
        </div>
      </div>

      <div style={{ position: 'relative', width: '100%', overflowX: 'auto' }}>
        <div className="heatmap-grid" style={{ minWidth: '780px' }}>
          {/* Header Row for Hours */}
          <div className="heatmap-label"></div>
          {hours.map((h) => (
            <div key={h} className="heatmap-header-cell">
              {h === 0 || h === 12 ? formatHour(h) : h % 4 === 0 ? formatHour(h) : h}
            </div>
          ))}

          {/* Grid Rows for Days */}
          {days.map((dayName, dIdx) => {
            const dayCells = data.filter((c) => c.dayIndex === dIdx);
            
            return (
              <React.Fragment key={dayName}>
                <div className="heatmap-label">{dayName}</div>
                {hours.map((hour) => {
                  const cell = dayCells.find((c) => c.hour === hour) || {
                    dayIndex: dIdx,
                    dayName,
                    hour,
                    revenue: 0,
                    count: 0
                  };
                  
                  // Calculate opacity based on revenue proportion
                  const ratio = cell.revenue / maxRevenue;
                  const opacity = cell.revenue === 0 ? 0.03 : 0.1 + ratio * 0.85;
                  
                  return (
                    <div
                      key={hour}
                      className="heatmap-cell"
                      style={{
                        background: cell.revenue === 0 
                          ? 'rgba(255, 255, 255, 0.02)' 
                          : `rgba(124, 58, 237, ${opacity})`,
                        border: '1px solid rgba(124, 58, 237, 0.05)',
                      }}
                      onMouseMove={(e) => handleMouseMove(e, cell)}
                      onMouseLeave={handleMouseLeave}
                    />
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>

        {/* Hover Tooltip */}
        {hoveredCell && (
          <div
            style={{
              position: 'absolute',
              left: `${tooltipPos.x}px`,
              top: `${tooltipPos.y}px`,
              background: 'rgba(15, 23, 42, 0.95)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              padding: '0.6rem 0.85rem',
              borderRadius: '10px',
              pointerEvents: 'none',
              boxShadow: '0 8px 25px -5px rgba(0, 0, 0, 0.6)',
              zIndex: 100,
              transition: 'transform 0.05s ease-out',
            }}
          >
            <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 700, color: '#fff', marginBottom: '0.25rem' }}>
              {hoveredCell.dayName} • {formatHour(hoveredCell.hour)}
            </p>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--color-primary)', fontWeight: 600 }}>
              Sales: <span style={{ color: '#fff' }}>{formatCurrency(hoveredCell.revenue)}</span>
            </p>
            <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Orders: <span style={{ color: '#fff', fontWeight: 600 }}>{hoveredCell.count}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
