import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Timezone APIs
export const timezoneAPI = {
  getAllZones: () => axios.get(`${API_BASE_URL}/timezone/zones`),
  getCurrentTime: (timezone) => axios.get(`${API_BASE_URL}/timezone/current/${encodeURIComponent(timezone)}`),
  compareTimezones: (timezones) => axios.post(`${API_BASE_URL}/timezone/compare`, { timezones }),
  searchTimezones: (query) => axios.get(`${API_BASE_URL}/timezone/search`, { params: { query } }),
  getPopularTimezones: () => axios.get(`${API_BASE_URL}/timezone/popular`)
};

// Currency APIs
export const currencyAPI = {
  getSupportedCurrencies: () => axios.get(`${API_BASE_URL}/currency/supported`),
  getRates: (base) => axios.get(`${API_BASE_URL}/currency/rates/${base}`),
  convertCurrency: (from, to, amount) => 
    axios.get(`${API_BASE_URL}/currency/convert`, { params: { from, to, amount } }),
  getUsdToInr: () => axios.get(`${API_BASE_URL}/currency/usd-inr`),
  compareToOne: (sources, destination) => 
    axios.post(`${API_BASE_URL}/currency/compare-to-one`, { sources, destination }),
  comparePairs: (pairs) => 
    axios.post(`${API_BASE_URL}/currency/compare-pairs`, { pairs })
};
