import { createContext, useContext, useState, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('p365_staff_user');
    return raw ? JSON.parse(raw) : null;
  });

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('p365_staff_token', data.token);
    localStorage.setItem('p365_staff_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const registerFirm = useCallback(async (payload) => {
    const { data } = await api.post('/auth/register-firm', payload);
    localStorage.setItem('p365_staff_token', data.token);
    localStorage.setItem('p365_staff_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('p365_staff_token');
    localStorage.removeItem('p365_staff_user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, registerFirm }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
