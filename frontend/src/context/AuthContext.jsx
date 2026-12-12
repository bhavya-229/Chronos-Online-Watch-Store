import React, { createContext, useState } from 'react';

export const AuthContext = createContext();

const loadUserFromStorage = () => {
  try {
    const stored =
      localStorage.getItem('userInfo') || sessionStorage.getItem('userInfo');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(loadUserFromStorage);
  const [token, setToken] = useState(() => loadUserFromStorage()?.token || null);

  const persist = (data) => {
    localStorage.setItem('userInfo', JSON.stringify(data));
    sessionStorage.removeItem('userInfo');
  };

  const login = (userData) => {
    setUser(userData);
    setToken(userData.token);
    persist(userData);
  };

  const updateUser = (userData) => {
    const merged = { ...user, ...userData, token: userData.token || token };
    setUser(merged);
    if (merged.token) setToken(merged.token);
    persist(merged);
  };

  const logout = () => {
    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    setUser(null);
    setToken(null);
    localStorage.removeItem('userInfo');
    sessionStorage.removeItem('userInfo');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};
