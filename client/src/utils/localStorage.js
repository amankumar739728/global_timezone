// LocalStorage utility functions

// Validate timezone identifier (IANA format: Continent/City with underscores)
const isValidTimezone = (tz) => {
  // Check if it's a string and matches IANA format
  if (typeof tz !== 'string') return false;
  // Must contain a slash and no spaces
  if (!tz.includes('/') || tz.includes(' ')) return false;
  // Try to use it with Intl.DateTimeFormat to ensure it's valid
  try {
    Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

export const storage = {
  // Favorites
  getFavoriteTimezones: () => {
    try {
      const stored = JSON.parse(localStorage.getItem('favoriteTimezones') || '[]');
      // Filter out any invalid timezone identifiers
      const valid = stored.filter(tz => isValidTimezone(tz));
      // If we filtered some out, update storage with only valid ones
      if (valid.length !== stored.length) {
        localStorage.setItem('favoriteTimezones', JSON.stringify(valid));
      }
      return valid;
    } catch {
      return [];
    }
  },
  
  setFavoriteTimezones: (timezones) => {
    // Only save valid timezone identifiers
    const valid = timezones.filter(tz => isValidTimezone(tz));
    localStorage.setItem('favoriteTimezones', JSON.stringify(valid));
  },
  
  getFavoriteCurrencyPairs: () => {
    try {
      return JSON.parse(localStorage.getItem('favoriteCurrencyPairs') || '[]');
    } catch {
      return [];
    }
  },
  
  setFavoriteCurrencyPairs: (pairs) => {
    localStorage.setItem('favoriteCurrencyPairs', JSON.stringify(pairs));
  },
  
  // Theme
  getTheme: () => {
    return localStorage.getItem('theme') || 'light';
  },
  
  setTheme: (theme) => {
    localStorage.setItem('theme', theme);
  },
  
  // User preferences
  getAutoRefresh: () => {
    return localStorage.getItem('autoRefresh') !== 'false';
  },
  
  setAutoRefresh: (enabled) => {
    localStorage.setItem('autoRefresh', enabled.toString());
  }
};
