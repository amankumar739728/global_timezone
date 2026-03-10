import React, { useState, useEffect } from 'react';
import { currencyAPI } from '../api';
import { storage } from '../utils/localStorage';
import { exportToJSON } from '../utils/exportData';

const CurrencyConverter = () => {
  const [currencies, setCurrencies] = useState({});
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('INR');
  const [amount, setAmount] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingCurrencies, setLoadingCurrencies] = useState(true);
  const [error, setError] = useState('');
  const [favorites, setFavorites] = useState([]);
  const [success, setSuccess] = useState('');
  const [feePercentage, setFeePercentage] = useState(0);

  useEffect(() => {
    loadCurrencies();
    const savedFavorites = storage.getFavoriteCurrencyPairs();
    setFavorites(savedFavorites);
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

  const handleConvert = async () => {
    if (!amount || amount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await currencyAPI.convertCurrency(fromCurrency, toCurrency, amount);
      setResult(response.data);
    } catch (err) {
      setError('Failed to convert currency. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const swapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
    setResult(null);
  };

  const toggleFavorite = () => {
    let newFavorites;
    
    if (favorites.some(f => f.from === fromCurrency && f.to === toCurrency)) {
      newFavorites = favorites.filter(f => !(f.from === fromCurrency && f.to === toCurrency));
      setSuccess('âœ“ Removed from favorites');
    } else {
      newFavorites = [...favorites, { from: fromCurrency, to: toCurrency }];
      setSuccess('â­ Added to favorites');
    }
    
    setFavorites(newFavorites);
    storage.setFavoriteCurrencyPairs(newFavorites);
    setTimeout(() => setSuccess(''), 2000);
  };

  const loadFavoritePair = (pair) => {
    setFromCurrency(pair.from);
    setToCurrency(pair.to);
    setResult(null);
  };

  const exportResult = () => {
    if (!result) return;
    
    const marketRate = parseFloat(result.to.amount).toFixed(2);
    const withFees = feePercentage > 0 
      ? (parseFloat(result.to.amount) * (1 - feePercentage / 100)).toFixed(2)
      : marketRate;
    
    const exportData = {
      timestamp: new Date().toISOString(),
      conversion: {
        from: {
          amount: result.from.amount,
          currency: result.from.currency,
          symbol: result.from.details.symbol
        },
        to: {
          amount: result.to.amount,
          currency: result.to.currency,
          symbol: result.to.details.symbol,
          marketRate,
          withFees,
          feePercentage
        },
        exchangeRate: result.rate
      }
    };
    
    exportToJSON(exportData, `currency-conversion-${new Date().toISOString().split('T')[0]}`);
    setSuccess('âœ“ Exported to JSON');
    setTimeout(() => setSuccess(''), 2000);
  };

  const isFavorite = favorites.some(f => f.from === fromCurrency && f.to === toCurrency);

  if (loadingCurrencies) {
    return (
      <div className="card">
        <h2>ðŸ’± Currency Converter</h2>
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
        <h2 style={{ margin: 0 }}>ðŸ’± Currency Converter</h2>
        {result && (
          <button className="export-btn" onClick={exportResult} title="Export result">
            ðŸ“¥ Export
          </button>
        )}
      </div>
      
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      {favorites.length > 0 && (
        <div style={{ marginBottom: '20px', padding: '15px', background: '#f0f9ff', borderRadius: '8px' }}>
          <label style={{ fontWeight: 'bold', marginBottom: '10px', display: 'block' }}>â­ Quick Access Favorites:</label>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {favorites.map((pair, idx) => (
              <button
                key={idx}
                onClick={() => loadFavoritePair(pair)}
                className="button button-secondary"
                style={{ padding: '6px 12px', fontSize: '0.85rem' }}
              >
                {pair.from} â†’ {pair.to}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-2">
        <div className="input-group">
          <label>From Currency</label>
          <select
            value={fromCurrency}
            onChange={(e) => {
              setFromCurrency(e.target.value);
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

        <div className="input-group">
          <label>To Currency</label>
          <select
            value={toCurrency}
            onChange={(e) => {
              setToCurrency(e.target.value);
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

      <div className="input-group">
        <label>Amount</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setResult(null);
          }}
          placeholder="Enter amount"
        />
      </div>

      <div className="input-group">
        <label>Transaction Fee (%) - Optional</label>
        <input
          type="number"
          min="0"
          max="100"
          step="0.1"
          value={feePercentage}
          onChange={(e) => setFeePercentage(parseFloat(e.target.value) || 0)}
          placeholder="e.g., 2.5 for 2.5% fee"
        />
        <div style={{ fontSize: '0.85rem', color: '#666', marginTop: '5px' }}>
          Common fees: PayPal 2.5%, Wise 0.5%, Credit Card 3%, Bank 1-2%
        </div>
      </div>

      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="button" onClick={handleConvert} disabled={loading}>
          {loading ? 'Converting...' : 'Convert'}
        </button>
        <button className="button button-secondary" onClick={swapCurrencies}>
          â‡„ Swap
        </button>
        <button 
          className={`favorite-btn ${isFavorite ? 'favorited' : ''}`}
          onClick={toggleFavorite}
          title={isFavorite ? "Remove from favorites" : "Add to favorites"}
        >
          {isFavorite ? 'â­ Favorited' : 'â˜† Add to Favorites'}
        </button>
      </div>

      {result && (
        <div className="currency-result">
          <h3>Conversion Result</h3>
          <div className="conversion-item">
            <div className="amount">
              {result.from.details.symbol} {parseFloat(result.from.amount).toFixed(2)} {result.from.currency}
              {' â†’ '}
              {result.to.details.symbol} {parseFloat(result.to.amount).toFixed(2)} {result.to.currency}
            </div>
            <div className="rate">
              Exchange Rate: 1 {result.from.currency} = {result.rate.toFixed(4)} {result.to.currency}
            </div>
          </div>
          
          {feePercentage > 0 && (
            <div className="conversion-item" style={{ borderLeft: '4px solid #d97706', marginTop: '10px' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>ðŸ’³ With {feePercentage}% Transaction Fee:</div>
              <div className="amount" style={{ color: '#d97706' }}>
                You'll receive: {result.to.details.symbol} {(parseFloat(result.to.amount) * (1 - feePercentage / 100)).toFixed(2)} {result.to.currency}
              </div>
              <div className="rate">
                Fee amount: {result.to.details.symbol} {(parseFloat(result.to.amount) * (feePercentage / 100)).toFixed(2)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CurrencyConverter;
