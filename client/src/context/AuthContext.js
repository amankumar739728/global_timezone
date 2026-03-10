import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

// Keys used in localStorage
const TOKEN_KEY = 'authToken';
const CURRENT_USER_KEY = 'currentUser';

const readToken = () => {
  return localStorage.getItem(TOKEN_KEY) || '';
};

const writeToken = (token) => {
  if (!token) {
    localStorage.removeItem(TOKEN_KEY);
  } else {
    localStorage.setItem(TOKEN_KEY, token);
  }
};

const readCurrentUser = () => {
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const writeCurrentUser = (user) => {
  if (!user) {
    localStorage.removeItem(CURRENT_USER_KEY);
  } else {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const init = async () => {
      const savedToken = readToken();
      const savedUser = readCurrentUser();

      if (savedToken) {
        try {
          const res = await axios.get('/api/auth/me', {
            headers: { Authorization: `Bearer ${savedToken}` }
          });
          setUser(res.data.user);
          writeCurrentUser(res.data.user);
          writeToken(savedToken);
        } catch {
          writeToken('');
          writeCurrentUser(null);
          setUser(null);
        }
      } else if (savedUser) {
        setUser(savedUser);
      }

      setLoading(false);
    };

    init();
  }, []);

  const signup = useCallback((email, password) => {
    setError('');
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setError('Email and password are required');
      return false;
    }

    return axios
      .post('/api/auth/signup', { email: normalizedEmail, password })
      .then((res) => {
        const { user: createdUser, token } = res.data;
        setUser(createdUser);
        writeCurrentUser(createdUser);
        writeToken(token);
        return true;
      })
      .catch((err) => {
        const msg = err.response?.data?.error || 'Signup failed';
        setError(msg);
        return false;
      });
  }, []);

  const login = useCallback((email, password) => {
    setError('');
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setError('Email and password are required');
      return false;
    }

    return axios
      .post('/api/auth/login', { email: normalizedEmail, password })
      .then((res) => {
        const { user: loggedInUser, token } = res.data;
        setUser(loggedInUser);
        writeCurrentUser(loggedInUser);
        writeToken(token);
        return true;
      })
      .catch((err) => {
        const msg = err.response?.data?.error || 'Login failed';
        setError(msg);
        return false;
      });
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    writeCurrentUser(null);
    writeToken('');
  }, []);

  const clearError = useCallback(() => setError(''), []);

  const value = {
    user,
    isAuthenticated: !!user,
    loading,
    error,
    login,
    signup,
    logout,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
