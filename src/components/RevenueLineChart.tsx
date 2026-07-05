import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface TimeSeriesItem {
  date: string;
  revenue: number;
  profit: number;
  isForecast?: boolean;
}

interface RevenueLineChartProps {
  data: TimeSeriesItem[];
  loading?: boolean;
}

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(val);
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const dataPoint = payload[0].payload;
    const isForecast = dataPoint.isForecast;

    return (
      <div
        style={{
          background: '#121212',
          backdropFilter: 'blur(12px)',
          border: `1px solid ${isForecast ? 'var(--color-warning)' : 'rgba(255, 255, 255, 0.08)'}`,
          padding: '0.75rem 1rem',
          borderRadius: '8px',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.6)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
          <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
            {label}
          </p>
          {isForecast && (
            <span style={{
              fontSize: '0.65rem',
              fontWeight: 700,
              background: 'rgba(245, 158, 11, 0.15)',
              color: 'var(--color-warning)',
              padding: '0.1rem 0.35rem',
              borderRadius: '4px',
              border: '1px solid rgba(245, 158, 11, 0.3)'
            }}>
              ML FORECAST
            </span>
          )}
        </div>
        
        <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-primary)' }}>
          {isForecast ? 'Forecasted Revenue' : 'Revenue'}: <span style={{ color: '#fff' }}>{formatCurrency(dataPoint.revenue)}</span>
        </p>
        <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-secondary)' }}>
          {isForecast ? 'Forecasted Profit' : 'Profit'}: <span style={{ color: '#fff' }}>{formatCurrency(dataPoint.profit)}</span>
        </p>
      </div>
    );
  }
  return null;
};

export default function RevenueLineChart({ data, loading = false }: RevenueLineChartProps) {
  if (loading) {
    return (
      <div className="glass-card" style={{ height: '360px', display: 'flex', flexDirection: 'column' }}>
        <div className="skeleton" style={{ width: '180px', height: '18px', marginBottom: '1.5rem' }}></div>
        <div className="skeleton" style={{ flex: 1, width: '100%' }}></div>
      </div>
    );
  }

  const chartData = data.map((item, idx) => {
    const isForecast = item.isForecast;
    const isLastActual = idx < data.length - 1 && data[idx + 1].isForecast;

    return {
      ...item,
      revenue_actual: isForecast ? null : item.revenue,
      profit_actual: isForecast ? null : item.profit,
      revenue_forecast: (isForecast || isLastActual) ? item.revenue : null,
      profit_forecast: (isForecast || isLastActual) ? item.profit : null,
    };
  });

  const hasForecast = data.some(item => item.isForecast);

  return (
    <div className="glass-card" style={{ height: '360px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
          Revenue & Profit Trends
        </h2>
        {hasForecast && (
          <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-secondary)' }}>
              <span style={{ width: '8px', height: '8px', background: 'var(--color-primary)', borderRadius: '50%' }}></span>
              Actuals
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--color-warning)' }}>
              <span style={{ width: '12px', height: '0px', borderTop: '2px dashed var(--color-warning)' }}></span>
              ML Forecast
            </span>
          </div>
        )}
      </div>
      
      <div style={{ flex: 1, width: '100%', minHeight: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.2} />
                <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-secondary)" stopOpacity={0.2} />
                <stop offset="95%" stopColor="var(--color-secondary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.02)" vertical={false} />
            <XAxis
              dataKey="date"
              stroke="var(--text-muted)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              dy={10}
            />
            <YAxis
              stroke="var(--text-muted)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => formatCurrency(v)}
            />
            <Tooltip content={<CustomTooltip />} />
            
            <Area
              type="monotone"
              dataKey="revenue_actual"
              stroke="var(--color-primary)"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorRevenue)"
              activeDot={{ r: 5, strokeWidth: 0, fill: 'var(--color-primary)' }}
            />
            <Area
              type="monotone"
              dataKey="profit_actual"
              stroke="var(--color-secondary)"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorProfit)"
              activeDot={{ r: 4, strokeWidth: 0, fill: 'var(--color-secondary)' }}
            />

            <Area
              type="monotone"
              dataKey="revenue_forecast"
              stroke="var(--color-warning)"
              strokeWidth={2.5}
              strokeDasharray="4 4"
              fillOpacity={0}
              activeDot={{ r: 5, strokeWidth: 1, stroke: 'var(--color-warning)', fill: '#000' }}
            />
            <Area
              type="monotone"
              dataKey="profit_forecast"
              stroke="#fb923c"
              strokeWidth={2}
              strokeDasharray="4 4"
              fillOpacity={0}
              activeDot={{ r: 4, strokeWidth: 1, stroke: '#fb923c', fill: '#000' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
