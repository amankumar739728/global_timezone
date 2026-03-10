import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const AuthModal = ({ onClose }) => {
  const { login, signup, error, clearError, isAuthenticated, user } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (isAuthenticated && onClose) {
      onClose();
    }
  }, [isAuthenticated, onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const action = mode === 'login' ? login : signup;
    const result = action(email, password);

    // login/signup now return a Promise<boolean>
    if (result && typeof result.then === 'function') {
      result.then((ok) => {
        if (ok && onClose) {
          onClose();
        }
      });
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    clearError();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ marginTop: 0 }}>{mode === 'login' ? 'Login to unlock advanced features' : 'Create your free account'}</h2>
        <p style={{ marginTop: '4px', marginBottom: '16px', color: '#555' }}>
          Access Data Visualization & Analytics, watchlists, and more.
        </p>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <button
            type="button"
            className={`button ${mode === 'login' ? '' : 'button-secondary'}`}
            onClick={() => switchMode('login')}
          >
            Login
          </button>
          <button
            type="button"
            className={`button ${mode === 'signup' ? '' : 'button-secondary'}`}
            onClick={() => switchMode('signup')}
          >
            Sign Up
          </button>
        </div>

        {isAuthenticated && user && (
          <div className="success" style={{ marginBottom: '12px' }}>
            Logged in as <strong>{user.email}</strong>
          </div>
        )}

        {error && (
          <div className="error" style={{ marginBottom: '12px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div className="input-group">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter a password"
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="button button-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button">
              {mode === 'login' ? 'Login' : 'Sign Up'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;
