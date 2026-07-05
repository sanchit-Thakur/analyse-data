import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface RepItem {
  name: string;
  revenue: number;
  profit: number;
}

interface SalesRepBarChartProps {
  data: RepItem[];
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
    return (
      <div
        style={{
          background: '#121212',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          padding: '0.75rem 1rem',
          borderRadius: '8px',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.6)',
        }}
      >
        <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: '#fff', marginBottom: '0.5rem' }}>
          {label}
        </p>
        <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-primary)' }}>
          Revenue: <span style={{ color: '#fff' }}>{formatCurrency(payload[0].value)}</span>
        </p>
        <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-secondary)' }}>
          Profit: <span style={{ color: '#fff' }}>{formatCurrency(payload[1].value)}</span>
        </p>
      </div>
    );
  }
  return null;
};

export default function SalesRepBarChart({ data, loading = false }: SalesRepBarChartProps) {
  if (loading) {
    return (
      <div className="glass-card" style={{ height: '360px', display: 'flex', flexDirection: 'column' }}>
        <div className="skeleton" style={{ width: '180px', height: '18px', marginBottom: '1.5rem' }}></div>
        <div className="skeleton" style={{ flex: 1, width: '100%' }}></div>
      </div>
    );
  }

  return (
    <div className="glass-card" style={{ height: '360px', display: 'flex', flexDirection: 'column' }}>
      <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1.5rem', color: 'var(--text-primary)' }}>
        Rep Performance Comparison
      </h2>
      <div style={{ flex: 1, width: '100%', minHeight: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barGap={8}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.02)" vertical={false} />
            <XAxis
              dataKey="name"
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
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.01)', radius: 6 }} />
            <Bar
              dataKey="revenue"
              fill="var(--color-primary)"
              radius={[4, 4, 0, 0]}
              maxBarSize={45}
            />
            <Bar
              dataKey="profit"
              fill="var(--color-secondary)"
              radius={[4, 4, 0, 0]}
              maxBarSize={45}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
