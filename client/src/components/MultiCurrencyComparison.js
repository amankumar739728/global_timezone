import React, { useState, useEffect } from 'react';
import { currencyAPI } from '../api';
import { exportToCSV } from '../utils/exportData';

const MultiCurrencyComparison = () => {
  const [currencies, setCurrencies] = useState({});
  const [sourceCurrencies, setSourceCurrencies] = useState(['USD', 'EUR', 'GBP']);
  const [destinationCurrency, setDestinationCurrency] = useState('INR');
  const [newSource, setNewSource] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingCurrencies, setLoadingCurrencies] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadCurrencies();
  }, []);

  const loadCurrencies = async () => {
    setLoadingCurrencies(true);
    try {
      const response = await currencyAPI.getSupportedCurrencies();
      setCurrencies(response.data.currencies);
    } catch (err) {
      setError('Failed to load currencies');
    } finally {
      setLoadingCurrencies(false);
    }
  };

  const handleCompare = async () => {
    if (sourceCurrencies.length === 0) {
      setError('Please add at least one source currency');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await currencyAPI.compareToOne(sourceCurrencies, destinationCurrency);
      setResult(response.data);
    } catch (err) {
      setError('Failed to compare currencies. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const exportComparison = () => {
    if (!result) return;
    
    const exportData = result.comparisons.map(comp => ({
      sourceCurrency: comp.source,
      destinationCurrency: comp.destination,
      exchangeRate: comp.rate.toFixed(4),
      amount: '1.00',
      convertedAmount: comp.rate.toFixed(2),
      sourceSymbol: comp.sourceDetails.symbol,
      destinationSymbol: comp.destinationDetails.symbol
    }));
    
    exportToCSV(exportData, `multi-currency-comparison-${new Date().toISOString().split('T')[0]}`);
    setSuccess('✓ Exported to CSV');
    setTimeout(() => setSuccess(''), 2000);
  };

  const addSourceCurrency = () => {
    if (!newSource) return;

    if (sourceCurrencies.includes(newSource)) {
      setError('This currency is already added');
      setTimeout(() => setError(''), 3000);
      return;
    }

    setSourceCurrencies([...sourceCurrencies, newSource]);
    setNewSource('');
    setResult(null);
  };

  const removeSourceCurrency = (currency) => {
    setSourceCurrencies(sourceCurrencies.filter(c => c !== currency));
    setResult(null);
  };

  const availableCurrencies = Object.keys(currencies).filter(
    code => !sourceCurrencies.includes(code)
  );

  if (loadingCurrencies) {
    return (
      <div className="card">
        <h2>🔄 Multi-Currency Comparison</h2>
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading currencies...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0 }}>🔄 Multi-Currency Comparison</h2>
        {result && (
          <button className="export-btn" onClick={exportComparison} title="Export comparison">
            📥 Export
          </button>
        )}
      </div>
      
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="input-group">
        <label>Compare Multiple Currencies Against One</label>
        <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '10px' }}>
          Add multiple source currencies and see their rates compared to a destination currency
        </p>
      </div>

      <div className="grid grid-2">
        <div>
          <h3>Source Currencies</h3>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
            <select
              value={newSource}
              onChange={(e) => setNewSource(e.target.value)}
              style={{ flex: 1 }}
            >
              <option value="">Select currency to add...</option>
              {availableCurrencies.map((code) => (
                <option key={code} value={code}>
                  {code} - {currencies[code].name}
                </option>
              ))}
            </select>
            <button className="button" onClick={addSourceCurrency}>
              Add
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {sourceCurrencies.map((currency) => (
              <div
                key={currency}
                style={{
                  background: '#667eea',
                  color: 'white',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <span>{currency}</span>
                <button
                  onClick={() => removeSourceCurrency(currency)}
                  style={{
                    background: 'rgba(255,255,255,0.3)',
                    border: 'none',
                    color: 'white',
                    cursor: 'pointer',
                    borderRadius: '50%',
                    width: '20px',
                    height: '20px',
                    fontSize: '14px',
                    lineHeight: '1'
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3>Destination Currency</h3>
          <select
            value={destinationCurrency}
            onChange={(e) => {
              setDestinationCurrency(e.target.value);
              setResult(null);
            }}
          >
            {Object.entries(currencies).map(([code, details]) => (
              <option key={code} value={code}>
                {code} - {details.name} ({details.symbol})
              </option>
            ))}
          </select>
        </div>
      </div>

      <button 
        className="button" 
        onClick={handleCompare} 
        disabled={loading || sourceCurrencies.length === 0}
        style={{ marginTop: '20px' }}
      >
        {loading ? 'Comparing...' : 'Compare Rates'}
      </button>

      {result && (
        <div className="currency-result">
          <h3>
            Comparison Results - All rates to {result.destination} ({result.destinationCurrency.name})
          </h3>
          <div className="grid grid-2">
            {result.comparisons.map((comp, index) => (
              <div key={index} className="conversion-item">
                {comp.error ? (
                  <div className="error">{comp.source}: {comp.error}</div>
                ) : (
                  <>
                    <h4 style={{ marginBottom: '8px', color: '#667eea' }}>
                      {comp.source} → {comp.destination}
                    </h4>
                    <div className="amount">
                      {comp.sourceCurrency.symbol}1 = {comp.destinationCurrency.symbol}{comp.rate.toFixed(4)}
                    </div>
                    <div className="rate">
                      {comp.sourceCurrency.name} to {comp.destinationCurrency.name}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {sourceCurrencies.length === 0 && (
        <div className="empty-state">
          <p>Add source currencies to start comparing exchange rates</p>
        </div>
      )}
    </div>
  );
};

export default MultiCurrencyComparison;
