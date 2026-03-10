import React, { useState, useEffect } from 'react';
import { currencyAPI } from '../api';
import { exportToCSV } from '../utils/exportData';

const UsdToInr = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadUsdToInr();

    if (autoRefresh) {
      const interval = setInterval(() => {
        loadUsdToInr();
      }, 60000); // Refresh every minute

      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const loadUsdToInr = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await currencyAPI.getUsdToInr();
      setData(response.data);
    } catch (err) {
      setError('Failed to load USD to INR rate');
    } finally {
      setLoading(false);
    }
  };

  const exportHistory = () => {
    if (!data || !data.history) return;
    
    const exportData = data.history.map(entry => ({
      date: entry.date,
      time: entry.time,
      rate: entry.rate.toFixed(4),
      usd: '1.00',
      inr: entry.rate.toFixed(2)
    }));
    
    exportToCSV(exportData, `usd-to-inr-history-${new Date().toISOString().split('T')[0]}`);
    setSuccess('✓ Exported to CSV');
    setTimeout(() => setSuccess(''), 2000);
  };

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0 }}>💵 ₹ USD to INR Live Tracker</h2>
        {data && data.history && data.history.length > 0 && (
          <button className="export-btn" onClick={exportHistory} title="Export history">
            📥 Export History
          </button>
        )}
      </div>
      
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div style={{ marginBottom: '20px' }}>
        <label>
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
            style={{ marginRight: '8px' }}
          />
          Auto-refresh every minute
        </label>
        <button 
          className="button" 
          onClick={loadUsdToInr} 
          disabled={loading}
          style={{ marginLeft: '15px' }}
        >
          {loading ? 'Refreshing...' : '🔄 Refresh Now'}
        </button>
      </div>

      {loading && !data && (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading USD to INR rate...</p>
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-2">
            <div className="conversion-item">
              <h3>Current Rate</h3>
              <div className="amount">
                $1 USD = ₹{data.currentRate.toFixed(2)} INR
              </div>
              <div className="rate">
                Last updated: {new Date(data.lastUpdated).toLocaleString()}
              </div>
            </div>

            <div className="conversion-item">
              <h3>Rate Change</h3>
              <div className="amount">
                {data.change >= 0 ? '+' : ''}{data.change.toFixed(4)}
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

          {data.history && data.history.length > 0 && (
            <div className="currency-result">
              <h3>Recent History (Last {data.history.length} updates)</h3>
              <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {data.history.slice().reverse().map((entry, index) => (
                  <div key={index} className="conversion-item">
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>₹{entry.rate.toFixed(4)}</span>
                      <span style={{ color: '#666', fontSize: '0.9rem' }}>
                        {entry.date} {entry.time}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default UsdToInr;
