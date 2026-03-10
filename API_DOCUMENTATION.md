# 🔧 API Documentation

Base URL: `http://localhost:5000/api`

## 🌍 Timezone Endpoints

### Get All Timezones
```http
GET /timezone/zones
```

**Response:**
```json
{
  "success": true,
  "totalZones": 593,
  "zones": ["Africa/Abidjan", "Africa/Accra", ...],
  "groupedZones": {
    "Africa": ["Africa/Abidjan", ...],
    "America": ["America/New_York", ...],
    "Asia": ["Asia/Tokyo", ...],
    "Europe": ["Europe/London", ...]
  }
}
```

### Get Current Time for Timezone
```http
GET /timezone/current/:timezone
```

**Parameters:**
- `timezone` - Timezone name (e.g., `America/New_York` or `America_New_York`)

**Example:**
```http
GET /timezone/current/Asia/Kolkata
```

**Response:**
```json
{
  "success": true,
  "timezone": "Asia/Kolkata",
  "datetime": "2026-03-09T14:30:00+05:30",
  "date": "2026-03-09",
  "time": "14:30:00",
  "formatted": "March 9th 2026, 2:30:00 pm",
  "utcOffset": "+05:30",
  "utcOffsetMinutes": 330,
  "isDST": false,
  "timestamp": 1772754000000
}
```

### Compare Multiple Timezones
```http
POST /timezone/compare
```

**Request Body:**
```json
{
  "timezones": ["America/New_York", "Europe/London", "Asia/Tokyo"]
}
```

**Response:**
```json
{
  "success": true,
  "count": 3,
  "comparisons": [
    {
      "timezone": "America/New_York",
      "datetime": "2026-03-09T04:00:00-05:00",
      "date": "2026-03-09",
      "time": "04:00:00",
      "formatted": "March 9th 2026, 4:00:00 am",
      "utcOffset": "-05:00",
      "utcOffsetMinutes": -300,
      "isDST": false,
      "timestamp": 1772754000000
    },
    ...
  ]
}
```

### Search Timezones
```http
GET /timezone/search?query=london
```

**Parameters:**
- `query` - Search term (city, country, or timezone part)

**Response:**
```json
{
  "success": true,
  "query": "london",
  "count": 2,
  "results": ["Europe/London", "America/Kentucky/Louisville"]
}
```

### Get Popular Timezones
```http
GET /timezone/popular
```

**Response:**
```json
{
  "success": true,
  "count": 11,
  "timezones": [
    {
      "timezone": "America/New_York",
      "city": "New York",
      "datetime": "2026-03-09T04:00:00-05:00",
      "time": "04:00:00",
      "formatted": "March 9th 2026, 4:00:00 am",
      "utcOffset": "-05:00",
      "timestamp": 1772754000000
    },
    ...
  ]
}
```

## 💱 Currency Endpoints

### Get Supported Currencies
```http
GET /currency/supported
```

**Response:**
```json
{
  "success": true,
  "count": 20,
  "currencies": {
    "USD": {
      "name": "US Dollar",
      "symbol": "$",
      "country": "United States"
    },
    "INR": {
      "name": "Indian Rupee",
      "symbol": "₹",
      "country": "India"
    },
    ...
  }
}
```

### Get Exchange Rates for Base Currency
```http
GET /currency/rates/:base
```

**Parameters:**
- `base` - Base currency code (e.g., `USD`, `EUR`, `INR`)

**Example:**
```http
GET /currency/rates/USD
```

**Response:**
```json
{
  "success": true,
  "cached": false,
  "base": "USD",
  "baseCurrency": {
    "name": "US Dollar",
    "symbol": "$",
    "country": "United States"
  },
  "date": "2026-03-09",
  "rates": {
    "INR": 83.45,
    "EUR": 0.92,
    "GBP": 0.79,
    "JPY": 149.50,
    ...
  },
  "timestamp": 1772754000000
}
```

### Convert Currency
```http
GET /currency/convert?from=USD&to=INR&amount=100
```

**Parameters:**
- `from` - Source currency code
- `to` - Destination currency code
- `amount` - Amount to convert (optional, default: 1)

**Response:**
```json
{
  "success": true,
  "from": {
    "currency": "USD",
    "details": {
      "name": "US Dollar",
      "symbol": "$",
      "country": "United States"
    },
    "amount": 100
  },
  "to": {
    "currency": "INR",
    "details": {
      "name": "Indian Rupee",
      "symbol": "₹",
      "country": "India"
    },
    "amount": 8345.00
  },
  "rate": 83.45,
  "calculation": "100 USD = 8345.00 INR",
  "timestamp": 1772754000000
}
```

### USD to INR with History
```http
GET /currency/usd-inr
```

**Response:**
```json
{
  "success": true,
  "from": "USD",
  "to": "INR",
  "currentRate": 83.45,
  "change": 0.15,
  "changePercentage": "0.18",
  "trend": "up",
  "history": [
    {
      "rate": 83.30,
      "timestamp": "2026-03-09T09:00:00.000Z",
      "date": "3/9/2026",
      "time": "9:00:00 AM"
    },
    {
      "rate": 83.45,
      "timestamp": "2026-03-09T09:01:00.000Z",
      "date": "3/9/2026",
      "time": "9:01:00 AM"
    }
  ],
  "lastUpdated": "2026-03-09T09:01:00.000Z"
}
```

### Compare Multiple to One Currency
```http
POST /currency/compare-to-one
```

**Request Body:**
```json
{
  "sources": ["USD", "EUR", "GBP"],
  "destination": "INR"
}
```

**Response:**
```json
{
  "success": true,
  "destination": "INR",
  "destinationCurrency": {
    "name": "Indian Rupee",
    "symbol": "₹",
    "country": "India"
  },
  "count": 3,
  "comparisons": [
    {
      "source": "USD",
      "sourceCurrency": {
        "name": "US Dollar",
        "symbol": "$",
        "country": "United States"
      },
      "destination": "INR",
      "destinationCurrency": {
        "name": "Indian Rupee",
        "symbol": "₹",
        "country": "India"
      },
      "rate": 83.45,
      "conversion": "1 USD = 83.45 INR"
    },
    ...
  ],
  "timestamp": 1772754000000
}
```

### Compare Multiple Currency Pairs
```http
POST /currency/compare-pairs
```

**Request Body:**
```json
{
  "pairs": [
    { "from": "USD", "to": "INR" },
    { "from": "EUR", "to": "USD" },
    { "from": "GBP", "to": "JPY" }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "count": 3,
  "comparisons": [
    {
      "from": "USD",
      "fromCurrency": {
        "name": "US Dollar",
        "symbol": "$",
        "country": "United States"
      },
      "to": "INR",
      "toCurrency": {
        "name": "Indian Rupee",
        "symbol": "₹",
        "country": "India"
      },
      "rate": 83.45,
      "conversion": "1 USD = 83.45 INR"
    },
    ...
  ],
  "timestamp": 1772754000000
}
```

## 🏥 Health Check
```http
GET /health
```

**Response:**
```json
{
  "status": "OK",
  "message": "World Clock & Currency API is running",
  "timestamp": "2026-03-09T09:00:00.000Z"
}
```

## ⚠️ Error Responses

All endpoints return errors in this format:
```json
{
  "success": false,
  "error": "Error message here"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `400` - Bad Request (invalid parameters)
- `404` - Not Found
- `500` - Internal Server Error

## 🔑 Rate Limiting

- Free API tier: 1500 requests/month
- Responses are cached for 10 minutes
- Repeated requests use cache (no API call)

## 📝 Notes

1. All timestamps are in milliseconds (Unix timestamp)
2. Timezone names use IANA timezone database format
3. Currency codes follow ISO 4217 standard
4. Dates are in ISO 8601 format
5. Currency rates update every 24 hours (via external API)

## 🧪 Testing with curl

**Get current time:**
```bash
curl http://localhost:5000/api/timezone/current/Asia/Kolkata
```

**Convert currency:**
```bash
curl "http://localhost:5000/api/currency/convert?from=USD&to=INR&amount=100"
```

**Compare timezones:**
```bash
curl -X POST http://localhost:5000/api/timezone/compare \
  -H "Content-Type: application/json" \
  -d '{"timezones": ["America/New_York", "Europe/London"]}'
```

**USD to INR:**
```bash
curl http://localhost:5000/api/currency/usd-inr
```

---

**For more details, see the main [README.md](README.md)**
