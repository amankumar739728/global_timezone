import React, { useEffect, useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { currencyAPI } from '../api';
import { exportToCSV } from '../utils/exportData';

// Advanced, login-gated analytics view
const AnalyticsDashboard = () => {
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exportSuccess, setExportSuccess] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;

    let isMounted = true;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await currencyAPI.getUsdToInr();
        if (isMounted) {
          setData(res.data);
        }
      } catch (err) {
        if (isMounted) {
          setError('Failed to load analytics data');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    load();

    const interval = setInterval(load, 60000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isAuthenticated]);

  const chartData = useMemo(() => {
    if (!data || !data.history) return [];
    return data.history.map((entry, index) => ({
      index,
      label: `${entry.date} ${entry.time}`,
      rate: entry.rate,
    }));
  }, [data]);

  const handleExport = () => {
    if (!chartData.length) return;

    const rows = chartData.map(point => ({
      dateTime: point.label,
      rate: point.rate,
    }));

    exportToCSV(rows, `usd-inr-trend-${new Date().toISOString().split('T')[0]}`);
    setExportSuccess('✓ Exported analytics data to CSV');
    setTimeout(() => setExportSuccess(''), 2000);
  };

  if (!isAuthenticated) {
    return (
      <div className="card">
        <h2>📊 Data Visualization &amp; Analytics</h2>
        <p style={{ marginTop: '8px', marginBottom: '16px', color: '#555' }}>
          Unlock advanced charts, comparison graphs, and analytics by creating a free account.
        </p>
        <div style={{ padding: '16px', borderRadius: '8px', background: 'var(--card-bg)', border: '1px dashed #999' }}>
          <ul style={{ textAlign: 'left', lineHeight: 1.8, margin: 0 }}>
            <li>Line charts for currency rate trends</li>
            <li>Multi-currency comparison graphs</li>
            <li>Heatmaps for best/worst performers</li>
            <li>Exportable analytics reports</li>
          </ul>
        </div>
        <p style={{ marginTop: '16px', color: '#777', fontStyle: 'italic' }}>
          Please login or sign up from the top-right corner to use these features.
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>📊 Data Visualization &amp; Analytics</h2>
      <p style={{ marginTop: '8px', marginBottom: '16px', color: '#555' }}>
        Live USD → INR trend, powered by your existing rate history endpoint.
      </p>

      {exportSuccess && <div className="success">{exportSuccess}</div>}

      {error && <div className="error">{error}</div>}

      {loading && !data && (
        <div className="loading-container">
          <div className="loading-spinner" />
          <p>Loading analytics data...</p>
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-2" style={{ marginBottom: '20px' }}>
            <div className="conversion-item">
              <h3>Current USD → INR</h3>
              <div className="amount">$1 = ₹{data.currentRate.toFixed(2)}</div>
              <div className="rate">
                Last updated: {new Date(data.lastUpdated).toLocaleString()}
              </div>
            </div>
            <div className="conversion-item">
              <h3>24h Change (approx)</h3>
              <div className="amount">
                {data.change >= 0 ? '+' : ''}
                {data.change.toFixed(4)}{' '}
                <span className={`trend-indicator ${data.trend}`}>
                  {data.trend === 'up' && '📈 '}
                  {data.trend === 'down' && '📉 '}
                  {data.trend === 'stable' && '➡️ '}
                  {data.changePercentage}%
                </span>
              </div>
              <div className="rate">
                {data.trend === 'up' && 'Dollar is gaining value'}
                {data.trend === 'down' && 'Dollar is losing value'}
                {data.trend === 'stable' && 'Rate is stable'}
              </div>
            </div>
          </div>

          {chartData.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
              <button className="export-btn" onClick={handleExport} title="Export chart data to CSV">
                📥 Export Chart Data
              </button>
            </div>
          )}

          {chartData.length > 0 && (
            <div style={{ width: '100%', height: 320 }}>
              <ResponsiveContainer>
                <LineChart data={chartData} margin={{ top: 10, right: 20, bottom: 40, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="index"
                    tickFormatter={(idx) => chartData[idx] && chartData[idx].timeLabel}
                    label={{ value: 'Time', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    tickFormatter={(v) => `₹${v.toFixed(2)}`}
                  />
                  <Tooltip
                    labelFormatter={(idx) =>
                      chartData[idx] ? chartData[idx].label : ''
                    }
                    formatter={(value) => [`₹${Number(value).toFixed(4)}`, 'Rate']}
                  />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    stroke="#667eea"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {chartData.length === 0 && !loading && (
            <p style={{ marginTop: '10px', color: '#777' }}>
              Not enough history yet to display a chart. Please keep the app open for
              a few minutes while data accumulates.
            </p>
          )}
        </>
      )}
    </div>
  );
};

export default AnalyticsDashboard;
