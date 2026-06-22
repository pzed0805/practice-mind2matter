import { createContext, useContext, useState, useCallback } from 'react';
import portalApi from '../services/portalApi';

const PortalAuthContext = createContext(null);

export function PortalAuthProvider({ children }) {
  const [client, setClient] = useState(() => {
    const raw = localStorage.getItem('p365_portal_client');
    return raw ? JSON.parse(raw) : null;
  });

  const login = useCallback(async (email, password) => {
    const { data } = await portalApi.post('/auth/login', { email, password });
    localStorage.setItem('p365_portal_token', data.token);
    localStorage.setItem('p365_portal_client', JSON.stringify(data.client));
    setClient(data.client);
    return data.client;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('p365_portal_token');
    localStorage.removeItem('p365_portal_client');
    setClient(null);
  }, []);

  return (
    <PortalAuthContext.Provider value={{ client, login, logout }}>
      {children}
    </PortalAuthContext.Provider>
  );
}

export function usePortalAuth() {
  const ctx = useContext(PortalAuthContext);
  if (!ctx) throw new Error('usePortalAuth must be used within PortalAuthProvider');
  return ctx;
}
