import React, { useState } from 'react';
import { timezoneAPI } from '../api';

const MeetingScheduler = () => {
  const [attendees, setAttendees] = useState([
    { id: 1, name: '', timezone: 'America/New_York' }
  ]);
  const [meetingTime, setMeetingTime] = useState('09:00');
  const [meetingTimezone, setMeetingTimezone] = useState('America/New_York');
  const [result, setResult] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [activeAttendeeId, setActiveAttendeeId] = useState(null);

  const popularTimezones = [
    'America/New_York', 'America/Los_Angeles', 'America/Chicago',
    'Europe/London', 'Europe/Paris', 'Europe/Berlin',
    'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Dubai', 'Asia/Kolkata',
    'Australia/Sydney', 'Pacific/Auckland'
  ];

  const addAttendee = () => {
    setAttendees([...attendees, { 
      id: Date.now(), 
      name: '', 
      timezone: 'America/New_York' 
    }]);
  };

  const removeAttendee = (id) => {
    if (attendees.length > 1) {
      setAttendees(attendees.filter(a => a.id !== id));
    }
  };

  const updateAttendee = (id, field, value) => {
    setAttendees(attendees.map(a => 
      a.id === id ? { ...a, [field]: value } : a
    ));
  };

  const calculateMeetingTimes = async () => {
    try {
      // Get time for each attendee's timezone
      // Get timezones for all attendees
      const timezones = attendees.map(a => a.timezone);
      await timezoneAPI.compareTimezones(timezones);  // Validate timezones exist
      
      // Calculate the meeting time in each timezone
      const meetingDate = new Date();
      const [hours, minutes] = meetingTime.split(':');
      meetingDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      
      const results = attendees.map((attendee) => {
        return {
          ...attendee,
          localTime: new Date(meetingDate).toLocaleTimeString('en-US', {
            timeZone: attendee.timezone,
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          }),
          localDate: new Date(meetingDate).toLocaleDateString('en-US', {
            timeZone: attendee.timezone,
            weekday: 'short',
            month: 'short',
            day: 'numeric'
          }),
          isBusinessHours: isBusinessHours(
            new Date(meetingDate).toLocaleTimeString('en-US', {
              timeZone: attendee.timezone,
              hour: '2-digit',
              hour12: false
            })
          ),
          timezone: attendee.timezone
        };
      });
      
      setResult(results);
    } catch (err) {
      console.error('Failed to calculate meeting times:', err);
    }
  };

  const isBusinessHours = (timeString) => {
    const hour = parseInt(timeString.split(':')[0]);
    return hour >= 9 && hour < 18; // 9 AM to 6 PM
  };

  const searchTimezones = async (query) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    
    try {
      const response = await timezoneAPI.searchTimezones(query);
      setSearchResults(response.data.results.slice(0, 8));
    } catch (err) {
      console.error('Search failed:', err);
    }
  };

  const findBestMeetingTime = () => {
    // Simple algorithm: Find time that's business hours for most attendees
    const hours = [];
    for (let h = 0; h < 24; h++) {
      hours.push({
        hour: h,
        score: 0,
        time: `${h.toString().padStart(2, '0')}:00`
      });
    }
    
    // This is a simplified version - in production, you'd calculate across timezones
    const businessStart = 9;
    const businessEnd = 18;
    
    hours.forEach(h => {
      if (h.hour >= businessStart && h.hour < businessEnd) {
        h.score = attendees.length;
      }
    });
    
    const best = hours.sort((a, b) => b.score - a.score)[0];
    setMeetingTime(best.time);
  };

  return (
    <div className="card">
      <h2>📅 Meeting Time Scheduler</h2>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        Find the perfect time for your global team meeting
      </p>

      <div className="input-group">
        <label>Meeting Time ({meetingTimezone})</label>
        <div style={{ display: 'flex', gap: '10px' }}>
          <input
            type="time"
            value={meetingTime}
            onChange={(e) => setMeetingTime(e.target.value)}
            style={{ flex: 1 }}
          />
          <select
            value={meetingTimezone}
            onChange={(e) => setMeetingTimezone(e.target.value)}
            style={{ flex: 1 }}
          >
            {popularTimezones.map(tz => (
              <option key={tz} value={tz}>
                {tz.split('/')[1].replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ marginTop: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h3>Attendees</h3>
          <button className="button" onClick={addAttendee} style={{ padding: '8px 16px', fontSize: '0.9rem' }}>
            + Add Attendee
          </button>
        </div>

        {attendees.map((attendee) => (
          <div key={attendee.id} style={{ 
            display: 'flex', 
            gap: '10px', 
            marginBottom: '15px',
            padding: '15px',
            background: '#f9f9f9',
            borderRadius: '8px'
          }}>
            <input
              type="text"
              placeholder="Attendee name"
              value={attendee.name}
              onChange={(e) => updateAttendee(attendee.id, 'name', e.target.value)}
              style={{ flex: 1 }}
            />
            
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                type="text"
                placeholder="Search timezone..."
                value={activeAttendeeId === attendee.id ? searchQuery : attendee.timezone.split('/')[1].replace(/_/g, ' ')}
                onChange={(e) => {
                  setActiveAttendeeId(attendee.id);
                  searchTimezones(e.target.value);
                }}
                onFocus={() => setActiveAttendeeId(attendee.id)}
                style={{ width: '100%' }}
              />
              
              {activeAttendeeId === attendee.id && searchResults.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: 'white',
                  border: '2px solid #667eea',
                  borderRadius: '6px',
                  maxHeight: '200px',
                  overflowY: 'auto',
                  zIndex: 10,
                  marginTop: '5px'
                }}>
                  {searchResults.map(tz => (
                    <div
                      key={tz}
                      onClick={() => {
                        updateAttendee(attendee.id, 'timezone', tz);
                        setSearchQuery('');
                        setSearchResults([]);
                        setActiveAttendeeId(null);
                      }}
                      style={{
                        padding: '10px',
                        cursor: 'pointer',
                        borderBottom: '1px solid #e0e0e0'
                      }}
                      onMouseEnter={(e) => e.target.style.backgroundColor = '#f5f5f5'}
                      onMouseLeave={(e) => e.target.style.backgroundColor = 'white'}
                    >
                      {tz.split('/').join(' / ').replace(/_/g, ' ')}
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            {attendees.length > 1 && (
              <button
                onClick={() => removeAttendee(attendee.id)}
                className="button button-secondary"
                style={{ padding: '8px 16px' }}
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
        <button className="button" onClick={calculateMeetingTimes}>
          Calculate Meeting Times
        </button>
        <button className="button button-secondary" onClick={findBestMeetingTime}>
          🎯 Find Best Time
        </button>
      </div>

      {result && (
        <div className="currency-result" style={{ marginTop: '30px' }}>
          <h3>Meeting Time for Each Attendee</h3>
          <div className="grid grid-2">
            {result.map((attendee, index) => (
              <div key={index} className="conversion-item" style={{
                borderLeft: `4px solid ${attendee.isBusinessHours ? '#16a34a' : '#dc2626'}`
              }}>
                <h4 style={{ marginBottom: '8px', color: '#667eea' }}>
                  {attendee.name || `Attendee ${index + 1}`}
                </h4>
                <div style={{ fontSize: '1.3rem', fontWeight: 'bold', marginBottom: '5px' }}>
                  {attendee.localTime}
                </div>
                <div style={{ color: '#666', marginBottom: '5px' }}>
                  {attendee.localDate}
                </div>
                <div style={{ fontSize: '0.9rem', color: '#666' }}>
                  {attendee.timezone.split('/')[1].replace(/_/g, ' ')}
                </div>
                <div style={{ 
                  marginTop: '10px',
                  padding: '5px 10px',
                  borderRadius: '4px',
                  background: attendee.isBusinessHours ? '#dcfce7' : '#fee2e2',
                  color: attendee.isBusinessHours ? '#16a34a' : '#dc2626',
                  fontSize: '0.85rem',
                  fontWeight: 'bold'
                }}>
                  {attendee.isBusinessHours ? '✓ Business Hours' : '✗ Outside Business Hours'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MeetingScheduler;
