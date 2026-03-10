# 🚀 Quick Start Guide

## ⚡ Fastest Way to Get Started

### 1️⃣ Install Everything (One Command)
Open PowerShell/CMD in the project folder:
```powershell
npm run install-all
```

### 2️⃣ Start the Application
```powershell
npm run dev
```

### 3️⃣ Open Your Browser
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

That's it! 🎉

## 📱 What You Can Do

### World Clock Tab
✅ Search for any city (try "Paris", "Tokyo", "Sydney")  
✅ Add multiple cities to compare times  
✅ Watch real-time clock updates  
✅ Remove cities you don't need  

### Currency Converter Tab
✅ Select any two currencies  
✅ Enter amount to convert  
✅ Use swap button to reverse  
✅ See live exchange rates  

### USD to INR Tab
✅ Track dollar-rupee rate in real-time  
✅ See if dollar is going up or down  
✅ View rate change history  
✅ Auto-refresh every minute  

### Multi-Currency Tab
✅ Add multiple source currencies  
✅ Compare all against one currency  
✅ See rates side-by-side  
✅ Perfect for travelers!  

## 🎯 Pro Tips

1. **Keep backend running** - Don't close the server terminal
2. **Auto-refresh** - Enable auto-refresh in USD to INR tab
3. **Search smart** - Type city name or country code
4. **Compare wisely** - Add 2-6 timezones for best view
5. **Cache benefit** - Rates are cached for 10 minutes (faster!)

## ⚠️ Common Issues

**Problem**: `Port 5000 already in use`  
**Solution**: Change port in `server/.env` to 5001

**Problem**: `Cannot connect to backend`  
**Solution**: Make sure backend is running: `npm run server`

**Problem**: `API rate limit`  
**Solution**: Free API allows 1500 requests/month. Wait or upgrade.

## 🎨 Customization

Want to change colors? Edit `client/src/index.css`  
Want to add more currencies? Edit `server/routes/currency.js`  
Want different timezones? They're auto-loaded from moment-timezone  

## 📞 Need Help?

Check the full [README.md](README.md) for detailed documentation!

---

**Happy Time Tracking & Currency Converting! 🌍💱**
