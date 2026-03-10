const express = require('express');
const router = express.Router();
const moment = require('moment-timezone');

// Get all available timezones
router.get('/zones', (req, res) => {
  try {
    const zones = moment.tz.names();
    // Group by continent/region
    const groupedZones = zones.reduce((acc, zone) => {
      const parts = zone.split('/');
      const region = parts[0];
      if (!acc[region]) {
        acc[region] = [];
      }
      acc[region].push(zone);
      return acc;
    }, {});
    
    res.json({
      success: true,
      totalZones: zones.length,
      zones: zones,
      groupedZones: groupedZones
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get current time for a specific timezone
router.get('/current/:timezone', (req, res) => {
  try {
    const timezone = req.params.timezone.replace(/_/g, '/');
    
    if (!moment.tz.zone(timezone)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid timezone'
      });
    }

    const currentTime = moment.tz(timezone);
    
    res.json({
      success: true,
      timezone: timezone,
      datetime: currentTime.format(),
      date: currentTime.format('YYYY-MM-DD'),
      time: currentTime.format('HH:mm:ss'),
      formatted: currentTime.format('MMMM Do YYYY, h:mm:ss a'),
      utcOffset: currentTime.format('Z'),
      utcOffsetMinutes: currentTime.utcOffset(),
      isDST: currentTime.isDST(),
      timestamp: currentTime.valueOf()
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get current time for multiple timezones (comparison)
router.post('/compare', (req, res) => {
  try {
    const { timezones } = req.body;
    
    if (!timezones || !Array.isArray(timezones) || timezones.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Please provide an array of timezones'
      });
    }

    const results = timezones.map(tz => {
      const timezone = tz.replace(/_/g, '/');
      
      if (!moment.tz.zone(timezone)) {
        return {
          timezone: timezone,
          error: 'Invalid timezone'
        };
      }

      const currentTime = moment.tz(timezone);
      
      return {
        timezone: timezone,
        datetime: currentTime.format(),
        date: currentTime.format('YYYY-MM-DD'),
        time: currentTime.format('HH:mm:ss'),
        formatted: currentTime.format('MMMM Do YYYY, h:mm:ss a'),
        utcOffset: currentTime.format('Z'),
        utcOffsetMinutes: currentTime.utcOffset(),
        isDST: currentTime.isDST(),
        timestamp: currentTime.valueOf()
      };
    });

    res.json({
      success: true,
      count: results.length,
      comparisons: results
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Search timezones by city/country
router.get('/search', (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a search query'
      });
    }

    const zones = moment.tz.names();
    const searchTerm = query.toLowerCase();
    const matches = zones.filter(zone => 
      zone.toLowerCase().includes(searchTerm)
    );

    res.json({
      success: true,
      query: query,
      count: matches.length,
      results: matches
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get popular timezones with current time
router.get('/popular', (req, res) => {
  try {
    const popularZones = [
      // Carmel, IN (same timezone as Indianapolis)
      'America/Indiana/Indianapolis',
      // Bengaluru, India
      'Asia/Kolkata',
      // Manila, Philippines
      'Asia/Manila',
      // Vancouver, BC
      'America/Vancouver',
      // São Paulo, Brazil
      'America/Sao_Paulo',
      // Argentina Santiago del Estero
      'America/Argentina/Santiago_del_Estero',
      // Oberstammheim, Switzerland
      'Europe/Zurich'
    ];

    const results = popularZones.map(timezone => {
      const currentTime = moment.tz(timezone);
      const city = timezone.split('/')[1].replace(/_/g, ' ');
      
      return {
        timezone: timezone,
        city: city,
        datetime: currentTime.format(),
        time: currentTime.format('HH:mm:ss'),
        formatted: currentTime.format('MMMM Do YYYY, h:mm:ss a'),
        utcOffset: currentTime.format('Z'),
        timestamp: currentTime.valueOf()
      };
    });

    res.json({
      success: true,
      count: results.length,
      timezones: results
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

module.exports = router;
