const express = require('express');
const router = express.Router();
const axios = require('axios');
const NodeCache = require('node-cache');

// Cache for 10 minutes (currency rates don't change that frequently)
const cache = new NodeCache({ stdTTL: 600 });

// Using exchangerate-api.com (free tier available - 1500 requests/month)
const EXCHANGE_API_BASE = 'https://open.exchangerate-api.com/v6/latest';

// Backup: Using a free currency API without API key
const FREE_CURRENCY_API = 'https://api.exchangerate-api.com/v4/latest';

// List of supported currencies
const SUPPORTED_CURRENCIES = {
  'USD': { name: 'US Dollar', symbol: '$', country: 'United States' },
  'EUR': { name: 'Euro', symbol: '€', country: 'European Union' },
  'GBP': { name: 'British Pound', symbol: '£', country: 'United Kingdom' },
  'JPY': { name: 'Japanese Yen', symbol: '¥', country: 'Japan' },
  'AUD': { name: 'Australian Dollar', symbol: 'A$', country: 'Australia' },
  'CAD': { name: 'Canadian Dollar', symbol: 'C$', country: 'Canada' },
  'CHF': { name: 'Swiss Franc', symbol: 'CHF', country: 'Switzerland' },
  'CNY': { name: 'Chinese Yuan', symbol: '¥', country: 'China' },
  'INR': { name: 'Indian Rupee', symbol: '₹', country: 'India' },
  'MXN': { name: 'Mexican Peso', symbol: '$', country: 'Mexico' },
  'BRL': { name: 'Brazilian Real', symbol: 'R$', country: 'Brazil' },
  'ZAR': { name: 'South African Rand', symbol: 'R', country: 'South Africa' },
  'RUB': { name: 'Russian Ruble', symbol: '₽', country: 'Russia' },
  'KRW': { name: 'South Korean Won', symbol: '₩', country: 'South Korea' },
  'SGD': { name: 'Singapore Dollar', symbol: 'S$', country: 'Singapore' },
  'HKD': { name: 'Hong Kong Dollar', symbol: 'HK$', country: 'Hong Kong' },
  'NOK': { name: 'Norwegian Krone', symbol: 'kr', country: 'Norway' },
  'SEK': { name: 'Swedish Krona', symbol: 'kr', country: 'Sweden' },
  'NZD': { name: 'New Zealand Dollar', symbol: 'NZ$', country: 'New Zealand' },
  'AED': { name: 'UAE Dirham', symbol: 'د.إ', country: 'United Arab Emirates' }
};

// Get all supported currencies
router.get('/supported', (req, res) => {
  res.json({
    success: true,
    count: Object.keys(SUPPORTED_CURRENCIES).length,
    currencies: SUPPORTED_CURRENCIES
  });
});

// Get latest rates for a base currency
router.get('/rates/:base', async (req, res) => {
  try {
    const base = req.params.base.toUpperCase();
    
    if (!SUPPORTED_CURRENCIES[base]) {
      return res.status(400).json({
        success: false,
        error: 'Unsupported currency code'
      });
    }

    // Check cache first
    const cacheKey = `rates_${base}`;
    const cachedData = cache.get(cacheKey);
    
    if (cachedData) {
      return res.json({
        success: true,
        cached: true,
        ...cachedData
      });
    }

    // Fetch from API
    const response = await axios.get(`${FREE_CURRENCY_API}/${base}`);
    const data = response.data;

    const result = {
      base: base,
      baseCurrency: SUPPORTED_CURRENCIES[base],
      date: data.date,
      rates: data.rates,
      timestamp: Date.now()
    };

    // Cache the result
    cache.set(cacheKey, result);

    res.json({
      success: true,
      cached: false,
      ...result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch exchange rates'
    });
  }
});

// Convert currency from source to destination
router.get('/convert', async (req, res) => {
  try {
    const { from, to, amount } = req.query;
    
    if (!from || !to) {
      return res.status(400).json({
        success: false,
        error: 'Please provide both source (from) and destination (to) currencies'
      });
    }

    const fromCurrency = from.toUpperCase();
    const toCurrency = to.toUpperCase();
    const convertAmount = parseFloat(amount) || 1;

    if (!SUPPORTED_CURRENCIES[fromCurrency] || !SUPPORTED_CURRENCIES[toCurrency]) {
      return res.status(400).json({
        success: false,
        error: 'Unsupported currency code'
      });
    }

    // Check cache
    const cacheKey = `convert_${fromCurrency}_${toCurrency}`;
    let rate = cache.get(cacheKey);

    if (!rate) {
      // Fetch from API
      const response = await axios.get(`${FREE_CURRENCY_API}/${fromCurrency}`);
      rate = response.data.rates[toCurrency];
      cache.set(cacheKey, rate);
    }

    const convertedAmount = convertAmount * rate;

    res.json({
      success: true,
      from: {
        currency: fromCurrency,
        details: SUPPORTED_CURRENCIES[fromCurrency],
        amount: convertAmount
      },
      to: {
        currency: toCurrency,
        details: SUPPORTED_CURRENCIES[toCurrency],
        amount: convertedAmount
      },
      rate: rate,
      calculation: `${convertAmount} ${fromCurrency} = ${convertedAmount.toFixed(2)} ${toCurrency}`,
      timestamp: Date.now()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to convert currency'
    });
  }
});

// USD to INR specific endpoint with history tracking
router.get('/usd-inr', async (req, res) => {
  try {
    const cacheKey = 'usd_inr_rate';
    const historyKey = 'usd_inr_history';
    
    // Fetch current rate
    const response = await axios.get(`${FREE_CURRENCY_API}/USD`);
    const currentRate = response.data.rates.INR;
    
    // Get history from cache
    let history = cache.get(historyKey) || [];
    
    // Add current rate to history
    const now = new Date();
    history.push({
      rate: currentRate,
      timestamp: now.toISOString(),
      date: now.toLocaleDateString(),
      time: now.toLocaleTimeString()
    });
    
    // Keep only last 100 entries
    if (history.length > 100) {
      history = history.slice(-100);
    }
    
    // Save history back to cache
    cache.set(historyKey, history, 86400); // Cache for 24 hours
    
    // Calculate change
    let change = 0;
    let changePercentage = 0;
    if (history.length > 1) {
      const previousRate = history[history.length - 2].rate;
      change = currentRate - previousRate;
      changePercentage = (change / previousRate) * 100;
    }

    res.json({
      success: true,
      from: 'USD',
      to: 'INR',
      currentRate: currentRate,
      change: change,
      changePercentage: changePercentage.toFixed(2),
      trend: change > 0 ? 'up' : change < 0 ? 'down' : 'stable',
      history: history.slice(-20), // Return last 20 entries
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch USD to INR rate'
    });
  }
});

// Compare multiple currencies against one destination
router.post('/compare-to-one', async (req, res) => {
  try {
    const { sources, destination } = req.body;
    
    if (!sources || !Array.isArray(sources) || sources.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Please provide an array of source currencies'
      });
    }

    if (!destination) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a destination currency'
      });
    }

    const dest = destination.toUpperCase();
    
    if (!SUPPORTED_CURRENCIES[dest]) {
      return res.status(400).json({
        success: false,
        error: 'Unsupported destination currency'
      });
    }

    const results = await Promise.all(
      sources.map(async (source) => {
        const src = source.toUpperCase();
        
        if (!SUPPORTED_CURRENCIES[src]) {
          return {
            source: src,
            error: 'Unsupported currency'
          };
        }

        try {
          const cacheKey = `convert_${src}_${dest}`;
          let rate = cache.get(cacheKey);

          if (!rate) {
            const response = await axios.get(`${FREE_CURRENCY_API}/${src}`);
            rate = response.data.rates[dest];
            cache.set(cacheKey, rate);
          }

          return {
            source: src,
            sourceCurrency: SUPPORTED_CURRENCIES[src],
            destination: dest,
            destinationCurrency: SUPPORTED_CURRENCIES[dest],
            rate: rate,
            conversion: `1 ${src} = ${rate.toFixed(2)} ${dest}`
          };
        } catch (error) {
          return {
            source: src,
            error: error.message
          };
        }
      })
    );

    res.json({
      success: true,
      destination: dest,
      destinationCurrency: SUPPORTED_CURRENCIES[dest],
      count: results.length,
      comparisons: results,
      timestamp: Date.now()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to compare currencies'
    });
  }
});

// Compare multiple currency pairs
router.post('/compare-pairs', async (req, res) => {
  try {
    const { pairs } = req.body;
    
    if (!pairs || !Array.isArray(pairs) || pairs.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Please provide an array of currency pairs [{from, to}, ...]'
      });
    }

    const results = await Promise.all(
      pairs.map(async (pair) => {
        const { from, to } = pair;
        const fromCurrency = from.toUpperCase();
        const toCurrency = to.toUpperCase();

        if (!SUPPORTED_CURRENCIES[fromCurrency] || !SUPPORTED_CURRENCIES[toCurrency]) {
          return {
            from: fromCurrency,
            to: toCurrency,
            error: 'Unsupported currency code'
          };
        }

        try {
          const cacheKey = `convert_${fromCurrency}_${toCurrency}`;
          let rate = cache.get(cacheKey);

          if (!rate) {
            const response = await axios.get(`${FREE_CURRENCY_API}/${fromCurrency}`);
            rate = response.data.rates[toCurrency];
            cache.set(cacheKey, rate);
          }

          return {
            from: fromCurrency,
            fromCurrency: SUPPORTED_CURRENCIES[fromCurrency],
            to: toCurrency,
            toCurrency: SUPPORTED_CURRENCIES[toCurrency],
            rate: rate,
            conversion: `1 ${fromCurrency} = ${rate.toFixed(2)} ${toCurrency}`
          };
        } catch (error) {
          return {
            from: fromCurrency,
            to: toCurrency,
            error: error.message
          };
        }
      })
    );

    res.json({
      success: true,
      count: results.length,
      comparisons: results,
      timestamp: Date.now()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to compare currency pairs'
    });
  }
});

module.exports = router;
