import { createContext, useContext, useState } from 'react';

const STORAGE_KEY = 'swiftparcel_auth';

const readStoredAuth = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { customer: null, token: null, role: null };
    const parsed = JSON.parse(raw);
    return {
      customer: parsed.customer || null,
      token: parsed.token || null,
      role: parsed.customer?.role || parsed.role || null,
    };
  } catch {
    return { customer: null, token: null, role: null };
  }
};

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(readStoredAuth);

  const login = (customer, token) => {
    const nextAuth = {
      customer,
      token,
      role: customer?.role || null,
    };
    setAuth(nextAuth);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
  };

  const logout = () => {
    setAuth({ customer: null, token: null, role: null });
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
