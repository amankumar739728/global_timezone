import React, { useState, useEffect, useMemo } from 'react';
import './index.css';
import WorldClock from './components/WorldClock';
import CurrencyConverter from './components/CurrencyConverter';
import UsdToInr from './components/UsdToInr';
import MultiCurrencyComparison from './components/MultiCurrencyComparison';
import MeetingScheduler from './components/MeetingScheduler';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import AuthModal from './components/AuthModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { storage } from './utils/localStorage';

const InnerApp = () => {
  const [activeTab, setActiveTab] = useState('world-clock');
  const [theme, setTheme] = useState(storage.getTheme());
  const [showHelp, setShowHelp] = useState(false);
  const [showAuth, setShowAuth] = useState(false);

  const { isAuthenticated, user, logout } = useAuth();

  const tabs = useMemo(() => [
    { id: 'world-clock', label: '🌍 World Clock', component: WorldClock },
    { id: 'meeting-scheduler', label: '📅 Meeting Scheduler', component: MeetingScheduler },
    { id: 'currency-converter', label: '💱 Currency Converter', component: CurrencyConverter },
    { id: 'usd-inr', label: '💵 USD to INR', component: UsdToInr },
    { id: 'multi-currency', label: '🔄 Multi-Currency', component: MultiCurrencyComparison },
    { id: 'analytics', label: '📊 Analytics (Login)', component: AnalyticsDashboard }
  ], []);

  useEffect(() => {
    // Apply theme
    document.documentElement.setAttribute('data-theme', theme);
    storage.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    // Keyboard shortcuts
    const handleKeyPress = (e) => {
      // Ctrl/Cmd + number for tabs
      if ((e.ctrlKey || e.metaKey) && e.key >= '1' && e.key <= '5') {
        e.preventDefault();
        const index = parseInt(e.key) - 1;
        if (tabs[index]) {
          setActiveTab(tabs[index].id);
        }
      }
      
      // Ctrl/Cmd + / for help
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        setShowHelp(true);
      }
      
      // Escape to close help
      if (e.key === 'Escape' && showHelp) {
        setShowHelp(false);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [showHelp, tabs]);

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  const ActiveComponent = tabs.find(tab => tab.id === activeTab)?.component;

  return (
    <div className="App">
      <header className="app-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
          <div>
            <h1>🌐 World Clock & Currency Exchange</h1>
            <p>Track time across the globe and compare currency rates in real-time</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            {isAuthenticated && user && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '8px', fontSize: '0.85rem' }}>
                <span>Signed in as <strong>{user.email}</strong></span>
                <button
                  onClick={logout}
                  className="button button-secondary"
                  style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                >
                  Logout
                </button>
              </div>
            )}
            {!isAuthenticated && (
              <button
                onClick={() => setShowAuth(true)}
                className="button button-secondary"
                title="Login or sign up to unlock advanced features"
                aria-label="Login or sign up"
                style={{ padding: '6px 12px', fontSize: '0.9rem' }}
              >
                Login / Sign Up
              </button>
            )}
            <button 
              onClick={toggleTheme} 
              className="icon-button"
              title="Toggle Dark Mode"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
            <button 
              onClick={() => setShowHelp(true)} 
              className="icon-button"
              title="Keyboard Shortcuts (Ctrl+/)"
              aria-label="Show help"
            >
              ❓
            </button>
          </div>
        </div>
      </header>

      <div className="tabs">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            title={`Ctrl+${index + 1}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {ActiveComponent && <ActiveComponent />}

      {showAuth && (
        <AuthModal onClose={() => setShowAuth(false)} />
      )}

      {showHelp && (
        <div className="modal-overlay" onClick={() => setShowHelp(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>⌨️ Keyboard Shortcuts</h2>
            <div className="shortcuts-list">
              <div className="shortcut-item">
                <kbd>Ctrl</kbd> + <kbd>1-5</kbd>
                <span>Switch between tabs</span>
              </div>
              <div className="shortcut-item">
                <kbd>Ctrl</kbd> + <kbd>/</kbd>
                <span>Show this help</span>
              </div>
              <div className="shortcut-item">
                <kbd>Esc</kbd>
                <span>Close modals</span>
              </div>
            </div>
            <h3 style={{ marginTop: '20px' }}>✨ Features</h3>
            <ul style={{ textAlign: 'left', lineHeight: '1.8' }}>
              <li>🌙 Dark mode toggle (top right)</li>
              <li>⭐ Save favorite timezones and currency pairs</li>
              <li>📥 Export data to CSV/JSON</li>
              <li>📅 Schedule meetings across timezones</li>
              <li>🕐 Business hours indicators</li>
              <li>🔄 Auto-refresh currency rates</li>
            </ul>
            <button className="button" onClick={() => setShowHelp(false)} style={{ marginTop: '20px' }}>
              Got it!
            </button>
          </div>
        </div>
      )}

      <footer style={{ 
        textAlign: 'center', 
        color: 'var(--text-color)', 
        marginTop: '40px',
        opacity: 0.7 
      }}>
        <p>Built with React & Node.js • Real-time updates • Free currency data</p>
        <p style={{ fontSize: '0.85rem', marginTop: '5px' }}>
          Press <kbd>Ctrl+/</kbd> for keyboard shortcuts
        </p>
      </footer>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <InnerApp />
    </AuthProvider>
  );
}

export default App;
