'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { DollarSign, Percent, Users, TrendingUp, AlertTriangle, RefreshCw, Target, Award, Download, FileText } from 'lucide-react';
import KpiCard from '../components/KpiCard';
import Filters from '../components/Filters';
import RevenueLineChart from '../components/RevenueLineChart';
import SalesRepBarChart from '../components/SalesRepBarChart';
import SalesHeatmap from '../components/SalesHeatmap';
import RoleSelector, { UserProfile, AVAILABLE_PROFILES } from '../components/RoleSelector';
import Chatbot from '../components/Chatbot';

interface KpiData {
  totalRevenue: number;
  profitMargin: number;
  activeCustomers: number;
  momGrowth: number;
}

interface FilterOptions {
  categories: string[];
  regions: string[];
}

interface DashboardState {
  kpis: KpiData;
  timeSeries: any[];
  salesReps: any[];
  heatmap: any[];
  filterOptions: FilterOptions;
}

const initialDashboardState: DashboardState = {
  kpis: {
    totalRevenue: 0,
    profitMargin: 0,
    activeCustomers: 0,
    momGrowth: 0,
  },
  timeSeries: [],
  salesReps: [],
  heatmap: [],
  filterOptions: {
    categories: [],
    regions: [],
  },
};

export default function Dashboard() {
  // Simulated Authentication State (RBAC)
  const [currentProfile, setCurrentProfile] = useState<UserProfile>(AVAILABLE_PROFILES[0]);

  // Filter States
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // UI States
  const [data, setData] = useState<DashboardState>(initialDashboardState);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch Dashboard Data from Python FastAPI with RBAC Headers
  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (selectedRegion) params.append('region', selectedRegion);
    if (selectedCategory) params.append('category', selectedCategory);

    try {
      const response = await fetch(`http://localhost:8000/api/dashboard?${params.toString()}`, {
        headers: {
          'X-User-Role': currentProfile.role,
          'X-User-Email': currentProfile.email,
        }
      });
      if (!response.ok) {
        throw new Error('API server returned an error response');
      }
      const json = await response.json();
      setData(json);
    } catch (err: any) {
      console.error('Error fetching dashboard data:', err);
      setError(
        'Could not connect to the Sales Dashboard Backend (FastAPI). Please check if your FastAPI server is running on http://localhost:8000 and the MySQL database credentials are configured in backend/.env.'
      );
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, selectedRegion, selectedCategory, currentProfile]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Handle Filter Changes
  const handleFilterChange = (filters: {
    startDate?: string;
    endDate?: string;
    region?: string;
    category?: string;
  }) => {
    if (filters.startDate !== undefined) setStartDate(filters.startDate);
    if (filters.endDate !== undefined) setEndDate(filters.endDate);
    if (filters.region !== undefined) setSelectedRegion(filters.region);
    if (filters.category !== undefined) setSelectedCategory(filters.category);
  };

  // Client-side CSV Exporter
  const exportToCSV = () => {
    if (!data.timeSeries || data.timeSeries.length === 0) return;
    
    // Define Headers
    const headers = ["Date/Period", "Revenue ($)", "Profit ($)", "Type"];
    
    // Map records into double-quoted CSV rows
    const rows = [
      headers.join(","),
      ...data.timeSeries.map((item) => {
        const type = item.isForecast ? "ML Projection" : "Actual Record";
        return `"${item.date}",${item.revenue},${item.profit},"${type}"`;
      }),
    ];

    // Create a Blob download
    const blob = new Blob([rows.join("\n")], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `sales_analytics_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Trigger PDF print via browser print dialogue
  const exportToPDF = () => {
    window.print();
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const salesQuota = 50000;
  const quotaProgress = Math.min(100, Math.round((data.kpis.totalRevenue / salesQuota) * 100));

  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="dashboard-header">
        <div className="dashboard-title">
          <h1>Enterprise Sales Analytics</h1>
          <p>Real-time relational database metrics aggregated from MySQL</p>
        </div>
        
        {/* Actions Menu */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <RoleSelector currentProfile={currentProfile} onProfileChange={setCurrentProfile} />
          
          {/* Export CSV Button */}
          <button
            onClick={exportToCSV}
            disabled={loading || data.timeSeries.length === 0}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              padding: '0.6rem 1rem',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'var(--transition-smooth)',
              opacity: loading || data.timeSeries.length === 0 ? 0.5 : 1,
            }}
            onMouseEnter={(e) => {
              if (!loading && data.timeSeries.length > 0) {
                e.currentTarget.style.borderColor = 'var(--text-primary)';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-color)';
              e.currentTarget.style.background = 'var(--bg-card)';
            }}
          >
            <Download size={14} />
            Export CSV
          </button>

          {/* Export PDF Button */}
          <button
            onClick={exportToPDF}
            disabled={loading}
            style={{
              background: '#ffffff',
              border: '1px solid #ffffff',
              color: '#000000',
              padding: '0.6rem 1rem',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'var(--transition-smooth)',
              opacity: loading ? 0.6 : 1,
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.85)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.85)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#ffffff';
              e.currentTarget.style.borderColor = '#ffffff';
            }}
          >
            <FileText size={14} />
            Export PDF
          </button>

          {/* Refresh Button */}
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              padding: '0.6rem 1rem',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'var(--transition-smooth)',
              opacity: loading ? 0.6 : 1,
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.borderColor = 'var(--text-primary)';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-color)';
              e.currentTarget.style.background = 'var(--bg-card)';
            }}
          >
            <RefreshCw size={14} className={loading ? 'skeleton' : ''} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </header>

      {/* Filters Toolbar */}
      <section style={{ marginBottom: '2rem' }}>
        <Filters
          startDate={startDate}
          endDate={endDate}
          selectedRegion={selectedRegion}
          selectedCategory={selectedCategory}
          categories={data.filterOptions.categories}
          regions={data.filterOptions.regions}
          onFilterChange={handleFilterChange}
        />
      </section>

      {/* Connection/Database Error Handler */}
      {error && (
        <div
          className="glass-card"
          style={{
            borderColor: 'var(--color-danger)',
            backgroundColor: 'rgba(239, 68, 68, 0.03)',
            marginBottom: '2rem',
            display: 'flex',
            gap: '1rem',
            alignItems: 'flex-start',
          }}
        >
          <AlertTriangle size={24} style={{ color: 'var(--color-danger)', flexShrink: 0, marginTop: '2px' }} />
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--color-danger)', marginBottom: '0.5rem' }}>
              Backend Connection Offline
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '1rem' }}>
              {error}
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <code style={{ fontSize: '0.8rem', color: 'var(--color-secondary)' }}>
                  # 1. Update backend/.env with your MySQL root password<br />
                  # 2. Seed database:<br />
                  python3 backend/seed.py<br />
                  # 3. Start API server:<br />
                  cd backend &amp;&amp; uvicorn main:app --reload --port 8000
                </code>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KPI metrics Cards */}
      <section className="kpi-grid">
        <KpiCard
          title={currentProfile.role === 'admin' ? 'Total Revenue' : 'My Total Sales'}
          value={formatCurrency(data.kpis.totalRevenue)}
          icon={<DollarSign size={20} />}
          trend={data.kpis.momGrowth}
          loading={loading && data.kpis.totalRevenue === 0}
        />
        <KpiCard
          title={currentProfile.role === 'admin' ? 'Profit Margin' : 'My Average Margin'}
          value={`${data.kpis.profitMargin}%`}
          icon={<Percent size={20} />}
          trend={data.kpis.profitMargin > 0 ? parseFloat((data.kpis.profitMargin * 0.1).toFixed(1)) : 0}
          trendSuffix="Margin index"
          loading={loading && data.kpis.profitMargin === 0}
        />
        <KpiCard
          title={currentProfile.role === 'admin' ? 'Active Customers' : 'My Unique Clients'}
          value={data.kpis.activeCustomers.toLocaleString()}
          icon={<Users size={20} />}
          trend={data.kpis.activeCustomers > 0 ? 4.2 : 0}
          trendSuffix="vs last week"
          loading={loading && data.kpis.activeCustomers === 0}
        />
        <KpiCard
          title="MoM Growth"
          value={`${data.kpis.momGrowth >= 0 ? '+' : ''}${data.kpis.momGrowth}%`}
          icon={<TrendingUp size={20} />}
          trend={data.kpis.momGrowth}
          trendSuffix="Relative shift"
          loading={loading && data.kpis.momGrowth === 0}
        />
      </section>

      {/* Charts Grid */}
      <section className="charts-grid">
        {/* Time-Series Line Chart */}
        <RevenueLineChart data={data.timeSeries} loading={loading && data.timeSeries.length === 0} />
        
        {/* Conditional Layout */}
        {currentProfile.role === 'admin' ? (
          <SalesRepBarChart data={data.salesReps} loading={loading && data.salesReps.length === 0} />
        ) : (
          <div className="glass-card" style={{ height: '360px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Target size={18} style={{ color: 'var(--color-primary)' }} />
                <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Personal Quota Progress
                </h2>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Track your active performance toward the company monthly sales quota target.
              </p>
            </div>

            <div style={{ margin: '2rem 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--color-secondary)' }}>
                {quotaProgress}%
              </div>
              <div style={{ width: '100%', height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '5px', overflow: 'hidden', marginTop: '1rem', border: '1px solid var(--border-color)' }}>
                <div style={{ 
                  width: `${quotaProgress}%`, 
                  height: '100%', 
                  background: 'linear-gradient(to right, var(--color-primary), var(--color-secondary))',
                  borderRadius: '5px',
                  transition: 'width 1s ease-out'
                }}></div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)', padding: '0.75rem 1rem', borderRadius: '12px' }}>
              <Award size={20} style={{ color: 'var(--color-warning)', flexShrink: 0 }} />
              <div style={{ fontSize: '0.8rem', lineHeight: '1.4', color: 'var(--text-secondary)' }}>
                You have achieved <strong>{formatCurrency(data.kpis.totalRevenue)}</strong> of your <strong>{formatCurrency(salesQuota)}</strong> target sales quota. Keep going!
              </div>
            </div>
          </div>
        )}
        
        {/* Peak Sales Heatmap */}
        <div className="heatmap-section">
          <SalesHeatmap data={data.heatmap} loading={loading && data.heatmap.length === 0} />
        </div>
      </section>

      {/* Floating AI Assistant Chatbot */}
      <Chatbot currentProfile={currentProfile} />
    </div>
  );
}
