import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: number;
  trendSuffix?: string;
  loading?: boolean;
}

export default function KpiCard({
  title,
  value,
  icon,
  trend,
  trendSuffix = "MoM",
  loading = false,
}: KpiCardProps) {
  if (loading) {
    return (
      <div className="glass-card" style={{ minHeight: '130px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div className="skeleton" style={{ width: '120px', height: '16px' }}></div>
          <div className="skeleton" style={{ width: '32px', height: '32px', borderRadius: '50%' }}></div>
        </div>
        <div className="skeleton" style={{ width: '160px', height: '32px', marginBottom: '0.75rem' }}></div>
        <div className="skeleton" style={{ width: '80px', height: '14px' }}></div>
      </div>
    );
  }

  const isPositive = trend !== undefined && trend >= 0;

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-secondary)' }}>{title}</span>
        <div style={{ 
          padding: '0.5rem', 
          borderRadius: '12px', 
          background: 'rgba(255, 255, 255, 0.04)', 
          color: 'var(--color-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          {icon}
        </div>
      </div>
      
      <div style={{ fontSize: '1.75rem', fontWeight: 700, margin: '0.25rem 0 0.5rem 0', color: 'var(--text-primary)' }}>
        {value}
      </div>

      {trend !== undefined && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.825rem' }}>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.1rem',
            padding: '0.15rem 0.4rem',
            borderRadius: '6px',
            fontWeight: 600,
            background: isPositive ? 'var(--color-success-glow)' : 'rgba(239, 68, 68, 0.1)',
            color: isPositive ? 'var(--color-success)' : 'var(--color-danger)'
          }}>
            {isPositive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {Math.abs(trend)}%
          </span>
          <span style={{ color: 'var(--text-muted)' }}>{trendSuffix}</span>
        </div>
      )}
    </div>
  );
}
