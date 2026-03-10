import React, { useState, useEffect, useCallback } from 'react';
import { timezoneAPI } from '../api';
import { storage } from '../utils/localStorage';
import { exportTimezonesComparison } from '../utils/exportData';

const WorldClock = () => {
  const [timezones, setTimezones] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedZone, setSelectedZone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentTimes, setCurrentTimes] = useState({});
  const [inputMode, setInputMode] = useState('dropdown'); // 'dropdown' or 'search'
  const [favorites, setFavorites] = useState([]);
  const [userTimezone, setUserTimezone] = useState('');

  // Popular cities grouped by continent
  const popularCities = {
    'North America': [
      { name: 'New York', zone: 'America/New_York' },
      { name: 'Los Angeles', zone: 'America/Los_Angeles' },
      { name: 'Chicago', zone: 'America/Chicago' },
      { name: 'Toronto', zone: 'America/Toronto' },
      { name: 'Mexico City', zone: 'America/Mexico_City' },
      { name: 'Vancouver', zone: 'America/Vancouver' }
    ],
    'Europe': [
      { name: 'London', zone: 'Europe/London' },
      { name: 'Paris', zone: 'Europe/Paris' },
      { name: 'Berlin', zone: 'Europe/Berlin' },
      { name: 'Madrid', zone: 'Europe/Madrid' },
      { name: 'Rome', zone: 'Europe/Rome' },
      { name: 'Amsterdam', zone: 'Europe/Amsterdam' },
      { name: 'Moscow', zone: 'Europe/Moscow' }
    ],
    'Asia': [
      { name: 'Tokyo', zone: 'Asia/Tokyo' },
      { name: 'Shanghai', zone: 'Asia/Shanghai' },
      { name: 'Hong Kong', zone: 'Asia/Hong_Kong' },
      { name: 'Singapore', zone: 'Asia/Singapore' },
      { name: 'Dubai', zone: 'Asia/Dubai' },
      { name: 'Mumbai', zone: 'Asia/Kolkata' },
      { name: 'Bangkok', zone: 'Asia/Bangkok' },
      { name: 'Seoul', zone: 'Asia/Seoul' }
    ],
    'Oceania': [
      { name: 'Sydney', zone: 'Australia/Sydney' },
      { name: 'Melbourne', zone: 'Australia/Melbourne' },
      { name: 'Auckland', zone: 'Pacific/Auckland' }
    ],
    'South America': [
      { name: 'São Paulo', zone: 'America/Sao_Paulo' },
      { name: 'Buenos Aires', zone: 'America/Argentina/Buenos_Aires' },
      { name: 'Lima', zone: 'America/Lima' }
    ],
    'Africa': [
      { name: 'Cairo', zone: 'Africa/Cairo' },
      { name: 'Johannesburg', zone: 'Africa/Johannesburg' },
      { name: 'Lagos', zone: 'Africa/Lagos' }
    ]
  };

  // Auto-detect user's timezone
  useEffect(() => {
    const detectedZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setUserTimezone(detectedZone);
  }, []);

  // Map any known corrupted timezone identifiers to valid IANA ones
  const getValidTimeZoneForIntl = (timezone) => {
    if (!timezone || typeof timezone !== 'string') return timezone;

    const normalized = timezone.trim();

    // Handle common corruptions for New York
    if (
      normalized === 'America/New_York' ||
      normalized === 'America/New York' ||
      normalized === 'America/New-York' ||
      normalized === 'America/New/York'
    ) {
      return 'America/New_York';
    }

    // Handle common corruptions for Los Angeles
    if (
      normalized === 'America/Los_Angeles' ||
      normalized === 'America/Los Angeles' ||
      normalized === 'America/Los-Angeles' ||
      normalized === 'America/Los/Angeles'
    ) {
      return 'America/Los_Angeles';
    }

    return normalized;
  };

  // Load favorites and popular timezones on mount
  useEffect(() => {
    const loadInitialTimezones = async () => {
      const savedFavorites = storage.getFavoriteTimezones();
      // Normalize any stored favorites to canonical timezone IDs
      const normalizedFavorites = savedFavorites.map(getValidTimeZoneForIntl);
      setFavorites(normalizedFavorites);
      storage.setFavoriteTimezones(normalizedFavorites);
      
      if (normalizedFavorites.length > 0) {
        await loadFavoriteTimezones(normalizedFavorites);
      } else {
        await loadPopularTimezones();
      }
    };
    
    loadInitialTimezones();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateAllTimes = useCallback(async () => {
    if (timezones.length === 0) return;

    try {
      const tzList = timezones.map(tz => tz.timezone);
      const response = await timezoneAPI.compareTimezones(tzList);
      const timesMap = {};
      const now = new Date();
      
      response.data.comparisons.forEach(comp => {
        // Convert server data to client format immediately using consistent formatting
        try {
          const canonicalTimezone = getValidTimeZoneForIntl(comp.timezone);
          const options = {
            timeZone: canonicalTimezone,
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
          };
          
          const formatter = new Intl.DateTimeFormat('en-US', options);
          const formatted = formatter.format(now);
          
          // Split into date and time parts
          // Format will be like: "Sun, Mar 9, 10:14:26 AM"
          const parts = formatted.split(', ');
          const dateString = parts.length >= 3 ? `${parts[0]}, ${parts[1]}` : parts[0] || 'N/A';
          const timeString = parts[parts.length - 1] || 'N/A';
          
          timesMap[canonicalTimezone] = {
            ...comp,
            timezone: canonicalTimezone,
            time: timeString,
            date: dateString,
            formatted: comp.formatted
          };
        } catch (err) {
          console.error(`Error formatting ${comp.timezone}:`, err);
          timesMap[comp.timezone] = comp;
        }
      });
      

      setCurrentTimes(timesMap);
    } catch (err) {
      console.error('Failed to update times:', err);
    }
  }, [timezones]);

  // Update times every second using client-side Date object
  useEffect(() => {
    // Initial fetch from server
    updateAllTimes();

    // Update every second using local time calculation
    const interval = setInterval(() => {
      setCurrentTimes(prevTimes => {
        // Safety check: ensure we have valid timezone data
        if (!prevTimes || Object.keys(prevTimes).length === 0) {
          return prevTimes;
        }

        const newTimes = {};
        const now = new Date();
        
        Object.keys(prevTimes).forEach(timezone => {
          try {
            const prevTime = prevTimes[timezone];
            
            // Format date and time together then split
            const options = {
              timeZone: getValidTimeZoneForIntl(timezone),
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
              second: '2-digit',
              hour12: true
            };
            
            const formatter = new Intl.DateTimeFormat('en-US', options);
            const formatted = formatter.format(now);
            
            // Split into date and time parts
            // Format will be like: "Sun, Mar 9, 10:14:26 AM"
            const parts = formatted.split(', ');
            const dateString = parts.length >= 3 ? `${parts[0]}, ${parts[1]}` : parts[0] || 'N/A';
            const timeString = parts[parts.length - 1] || 'N/A';
            
            newTimes[timezone] = {
              ...prevTime,
              time: timeString,
              date: dateString,
              formatted: `${dateString}, ${timeString}`
            };
          } catch (err) {
            console.error(`Error formatting timezone ${timezone}:`, err);
            // Keep the previous time if there's an error
            newTimes[timezone] = prevTimes[timezone];
          }
        });
        return newTimes;
      });
    }, 1000);

    // Refresh from server every 60 seconds to stay accurate
    const refreshInterval = setInterval(() => {
      updateAllTimes();
    }, 60000);

    return () => {
      clearInterval(interval);
      clearInterval(refreshInterval);
    };
  }, [updateAllTimes]);

  const loadFavoriteTimezones = async (favoriteZones) => {
    setLoading(true);
    try {
      const response = await timezoneAPI.compareTimezones(favoriteZones);
      // Ensure all timezone IDs are stored in canonical form
      const normalizedComparisons = response.data.comparisons.map(comp => {
        const canonicalTimezone = getValidTimeZoneForIntl(comp.timezone);
        return {
          ...comp,
          timezone: canonicalTimezone
        };
      });
      setTimezones(normalizedComparisons);
      
      // Immediately format the times for display
      const timesMap = {};
      const now = new Date();
      normalizedComparisons.forEach(comp => {
        try {
          const options = {
            timeZone: getValidTimeZoneForIntl(comp.timezone),
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
          };
          
          const formatter = new Intl.DateTimeFormat('en-US', options);
          const formatted = formatter.format(now);
          const parts = formatted.split(', ');
          const dateString = parts.length >= 3 ? `${parts[0]}, ${parts[1]}` : parts[0] || 'N/A';
          const timeString = parts[parts.length - 1] || 'N/A';
          
          timesMap[comp.timezone] = {
            ...comp,
            time: timeString,
            date: dateString,
            formatted: comp.formatted
          };
        } catch (err) {
          console.error(`Error formatting ${comp.timezone}:`, err);
          timesMap[comp.timezone] = comp;
        }
      });
      setCurrentTimes(timesMap);
    } catch (err) {
      setError('Failed to load favorite timezones');
      loadPopularTimezones();
    } finally {
      setLoading(false);
    }
  };

  const loadPopularTimezones = async () => {
    setLoading(true);
    try {
      const response = await timezoneAPI.getPopularTimezones();
      const popularZonesRaw = response.data.timezones;
      // Normalize timezone IDs so they are consistent across all flows
      const popularZones = popularZonesRaw.map(tz => {
        const canonicalTimezone = getValidTimeZoneForIntl(tz.timezone);
        return {
          ...tz,
          timezone: canonicalTimezone
        };
      });
      setTimezones(popularZones);
      
      // Immediately format the times for display
      const timesMap = {};
      const now = new Date();
      popularZones.forEach(tz => {
        try {
          const options = {
            timeZone: getValidTimeZoneForIntl(tz.timezone),
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
          };
          
          const formatter = new Intl.DateTimeFormat('en-US', options);
          const formatted = formatter.format(now);
          const parts = formatted.split(', ');
          const dateString = parts.length >= 3 ? `${parts[0]}, ${parts[1]}` : parts[0] || 'N/A';
          const timeString = parts[parts.length - 1] || 'N/A';
          
          const canonicalTimezone = getValidTimeZoneForIntl(tz.timezone);
          timesMap[canonicalTimezone] = {
            ...tz,
            timezone: canonicalTimezone,
            time: timeString,
            date: dateString,
            formatted: tz.formatted
          };
        } catch (err) {
          console.error(`Error formatting ${tz.timezone}:`, err);
          timesMap[tz.timezone] = tz;
        }
      });
      setCurrentTimes(timesMap);
    } catch (err) {
      setError('Failed to load popular timezones');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await timezoneAPI.searchTimezones(query);
      setSearchResults(response.data.results.slice(0, 10));
    } catch (err) {
      console.error('Search failed:', err);
    }
  };

  const addTimezone = async () => {
    if (!selectedZone) return;

    // Check if already added
    const canonicalSelectedZone = getValidTimeZoneForIntl(selectedZone);
    if (timezones.find(tz => tz.timezone === canonicalSelectedZone)) {
      setError('This timezone is already added');
      setTimeout(() => setError(''), 3000);
      return;
    }

    setLoading(true);
    try {
      const response = await timezoneAPI.getCurrentTime(selectedZone);
      const apiData = response.data;
      const canonicalTimezone = getValidTimeZoneForIntl(apiData.timezone || canonicalSelectedZone);
      const normalizedData = {
        ...apiData,
        timezone: canonicalTimezone
      };
      const cityName = formatTimezone(canonicalTimezone);
      
      // Add to timezones list
      setTimezones([...timezones, normalizedData]);
      
      // Immediately format the new timezone for display
      const now = new Date();
      try {
        const options = {
          timeZone: canonicalTimezone,
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        };
        
        const formatter = new Intl.DateTimeFormat('en-US', options);
        const formatted = formatter.format(now);
        const parts = formatted.split(', ');
        const dateString = parts.length >= 3 ? `${parts[0]}, ${parts[1]}` : parts[0] || 'N/A';
        const timeString = parts[parts.length - 1] || 'N/A';
        
        setCurrentTimes(prev => ({
          ...prev,
          [canonicalTimezone]: {
            ...normalizedData,
            time: timeString,
            date: dateString,
            formatted: normalizedData.formatted
          }
        }));
      } catch (formatErr) {
        console.error('Error formatting new timezone:', formatErr);
      }
      
      setSelectedZone('');
      setSearchQuery('');
      setSearchResults([]);
      setError('');
      
      // Show success message
      setSuccess(`✓ ${cityName} added successfully!`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error adding timezone:', err);
      const errorMessage = err.response?.data?.error || 'Failed to add timezone';
      setError(`Error: ${errorMessage}`);
      setTimeout(() => setError(''), 5000);
    } finally {
      setLoading(false);
    }
  };

  const removeTimezone = (timezone) => {
    setTimezones(timezones.filter(tz => tz.timezone !== timezone));
  };

  const toggleFavorite = (timezone) => {
    const canonicalTimezone = getValidTimeZoneForIntl(timezone);
    let newFavorites;
    if (favorites.includes(canonicalTimezone)) {
      newFavorites = favorites.filter(tz => tz !== canonicalTimezone);
      setSuccess(`✓ Removed from favorites`);
    } else {
      newFavorites = [...favorites, canonicalTimezone];
      setSuccess(`⭐ Added to favorites`);
    }
    setFavorites(newFavorites);
    storage.setFavoriteTimezones(newFavorites);
    setTimeout(() => setSuccess(''), 2000);
  };

  const exportTimezones = () => {
    const exportData = timezones.map(tz => {
      const currentTime = currentTimes[tz.timezone] || tz;
      const time12Hour = currentTime.formatted 
        ? currentTime.formatted.split(', ')[1]
        : currentTime.time;
      const formattedDate = currentTime.formatted
        ? currentTime.formatted.split(', ')[0]
        : currentTime.date;
      
      return {
        timezone: formatTimezone(currentTime.timezone),
        time: time12Hour,
        date: formattedDate,
        utcOffset: currentTime.utcOffset,
        isDST: currentTime.isDST ? 'Yes' : 'No'
      };
    });
    
    exportTimezonesComparison(exportData);
    setSuccess('✓ Exported to CSV');
    setTimeout(() => setSuccess(''), 2000);
  };

  const getBusinessHoursStatus = (timezone) => {
    const currentTime = currentTimes[timezone] || timezones.find(tz => tz.timezone === timezone);
    if (!currentTime || !currentTime.formatted) return 'unknown';
    
    // Extract hour for business hours check
    const hour24 = new Date(currentTime.formatted).getHours();
    
    if (hour24 >= 9 && hour24 < 18) return 'work';
    if ((hour24 >= 7 && hour24 < 9) || (hour24 >= 18 && hour24 < 21)) return 'early-late';
    return 'night';
  };

  // Custom display names for specific default cities
  const customTimezoneNames = {
    'America/Indiana/Indianapolis': 'Carmel, IN',
    'Asia/Kolkata': 'Bengaluru, India',
    'Asia/Manila': 'Manila, Philippines',
    'America/Vancouver': 'Vancouver, BC',
    'America/Sao_Paulo': 'São Paulo, Brazil',
    'America/Argentina/Santiago_del_Estero': 'Argentina Santiago del Estero',
    'Europe/Zurich': 'Oberstammheim'
  };

  const formatTimezone = (timezone) => {
    if (!timezone) return '';
    // Always show a clean, canonical name even if the stored ID is corrupted
    const canonical = getValidTimeZoneForIntl(timezone);
    if (customTimezoneNames[canonical]) {
      return customTimezoneNames[canonical];
    }
    return canonical.split('/').join(' / ').replace(/_/g, ' ');
  };

  if (loading) {
    return <div className="loading">Loading timezones...</div>;
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0 }}>🌍 World Clock - Live Time Comparison</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          {timezones.length > 0 && (
            <button className="export-btn" onClick={exportTimezones} title="Export to CSV">
              📥 Export
            </button>
          )}
          {userTimezone && !timezones.find(tz => tz.timezone === userTimezone) && (
            <button 
              className="button" 
              onClick={async () => {
                try {
                  const response = await timezoneAPI.getCurrentTime(userTimezone);
                  const apiData = response.data;
                  const canonicalTimezone = getValidTimeZoneForIntl(apiData.timezone || userTimezone);
                  const normalizedData = {
                    ...apiData,
                    timezone: canonicalTimezone
                  };
                  setTimezones([normalizedData, ...timezones]);
                  setSuccess('✓ Added your timezone');
                  setTimeout(() => setSuccess(''), 2000);
                } catch (err) {
                  console.error('Failed to add user timezone:', err);
                }
              }}
              style={{ padding: '8px 16px', fontSize: '0.9rem' }}
              title="Add your current timezone"
            >
              📍 Add My Location
            </button>
          )}
        </div>
      </div>
      
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="input-group">
        <label>Add City/Country</label>
        
        {/* Toggle between dropdown and search */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
          <button 
            className={`button ${inputMode === 'dropdown' ? '' : 'button-secondary'}`}
            onClick={() => {
              setInputMode('dropdown');
              setSearchQuery('');
              setSearchResults([]);
              setError('');
              setSuccess('');
            }}
            style={{ padding: '8px 16px', fontSize: '0.9rem' }}
          >
            📋 Select from List
          </button>
          <button 
            className={`button ${inputMode === 'search' ? '' : 'button-secondary'}`}
            onClick={() => {
              setInputMode('search');
              setSelectedZone('');
              setError('');
              setSuccess('');
            }}
            style={{ padding: '8px 16px', fontSize: '0.9rem' }}
          >
            🔍 Search
          </button>
        </div>

        {/* Dropdown Mode */}
        {inputMode === 'dropdown' && (
          <select
            value={selectedZone}
            onChange={(e) => {
              setSelectedZone(e.target.value);
              setError('');
              setSuccess('');
            }}
            style={{ width: '100%' }}
          >
            <option value="">-- Select a city --</option>
            {Object.entries(popularCities).map(([continent, cities]) => (
              <optgroup key={continent} label={continent}>
                {cities.map(city => (
                  <option key={city.zone} value={city.zone}>
                    {city.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        )}

        {/* Search Mode */}
        {inputMode === 'search' && (
          <>
            <input
              type="text"
              placeholder="Type to search for any city or country..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
            />
            {searchResults.length > 0 && (
              <div style={{ marginTop: '10px', border: '2px solid #667eea', borderRadius: '6px', overflow: 'hidden', maxHeight: '300px', overflowY: 'auto' }}>
                {searchResults.map((zone) => (
                  <div
                    key={zone}
                    onClick={() => {
                      setSelectedZone(zone);
                      setError('');
                      setSuccess('');
                    }}
                    style={{
                      padding: '10px',
                      cursor: 'pointer',
                      backgroundColor: selectedZone === zone ? '#667eea' : 'white',
                      color: selectedZone === zone ? 'white' : '#333',
                      borderBottom: '1px solid #e0e0e0',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      if (selectedZone !== zone) {
                        e.target.style.backgroundColor = '#f5f5f5';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (selectedZone !== zone) {
                        e.target.style.backgroundColor = 'white';
                      }
                    }}
                  >
                    {formatTimezone(zone)}
                  </div>
                ))}
              </div>
            )}
            {searchQuery.length > 0 && searchResults.length === 0 && (
              <div style={{ marginTop: '10px', padding: '10px', color: '#666', fontStyle: 'italic' }}>
                No results found. Try a different search term.
              </div>
            )}
          </>
        )}
      </div>

      {selectedZone && (
        <div style={{ marginTop: '15px', display: 'flex', gap: '10px', alignItems: 'center', background: '#f0f9ff', padding: '15px', borderRadius: '8px', border: '2px solid #667eea' }}>
          <span style={{ flex: 1, color: '#333', fontWeight: '600' }}>
            Selected: {formatTimezone(selectedZone)}
          </span>
          <button className="button" onClick={addTimezone}>
            ➕ Add
          </button>
          <button 
            className="button button-secondary" 
            onClick={() => {
              setSelectedZone('');
              setError('');
              setSuccess('');
              if (inputMode === 'search') {
                setSearchQuery('');
                setSearchResults([]);
              }
            }}
          >
            ✖ Cancel
          </button>
        </div>
      )}

      <div className="grid grid-2" style={{ marginTop: '30px' }}>
        {timezones.map((tz) => {
          const currentTime = currentTimes[tz.timezone] || tz;
          
          // Use the time and date directly from state (updated every second by interval)
          const time12Hour = currentTime.time || 'Loading...';
          const formattedDate = currentTime.date || 'Loading...';
          
          const businessStatus = getBusinessHoursStatus(tz.timezone);
          const isFavorite = favorites.includes(tz.timezone);
          const isUserZone = tz.timezone === userTimezone;
          
          return (
            <div key={tz.timezone} className="timezone-card">
              <div style={{ position: 'absolute', top: '10px', right: '10px', display: 'flex', gap: '5px' }}>
                <button
                  className={`favorite-btn ${isFavorite ? 'favorited' : ''}`}
                  onClick={() => toggleFavorite(tz.timezone)}
                  title={isFavorite ? "Remove from favorites" : "Add to favorites"}
                >
                  {isFavorite ? '⭐' : '☆'}
                </button>
                <button
                  className="remove-btn"
                  onClick={() => removeTimezone(tz.timezone)}
                  title="Remove this timezone"
                >
                  ×
                </button>
              </div>
              <h3>
                {isUserZone && '📍 '}
                {formatTimezone(currentTime.timezone)}
              </h3>
              <div className="time">{time12Hour}</div>
              <div className="date">{formattedDate}</div>
              <div className="offset">UTC {currentTime.utcOffset}</div>
              {currentTime.isDST && (
                <div style={{ marginTop: '5px', fontSize: '0.85rem' }}>
                  ☀️ Daylight Saving Time
                </div>
              )}
              <div className={`business-hours-badge ${businessStatus}`} style={{ marginTop: '10px' }}>
                {businessStatus === 'work' && '💼 Business Hours'}
                {businessStatus === 'early-late' && '🌅 Early/Late'}
                {businessStatus === 'night' && '🌙 Night Time'}
              </div>
            </div>
          );
        })}
      </div>

      {timezones.length === 0 && (
        <div className="empty-state">
          <p>No timezones added yet. Search and add cities to compare times!</p>
        </div>
      )}
    </div>
  );
};

export default WorldClock;
