import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, normalizeRole } from '../types';
import { authApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isImpersonating: boolean;
  impersonatorName: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
  startImpersonation: (customerToken: string, customerUser: User, adminName: string) => void;
  exitImpersonation: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('fbc_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isImpersonating, setIsImpersonating] = useState<boolean>(() => !!localStorage.getItem('fbc_admin_token'));
  const [impersonatorName, setImpersonatorName] = useState<string | null>(() => localStorage.getItem('fbc_impersonator_name'));

  const fetchUser = async () => {
    const savedToken = localStorage.getItem('fbc_token');
    if (!savedToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const res = await authApi.getMe();
      const normRole = normalizeRole(res.user?.role);
      const normalizedUser: User = {
        ...res.user,
        role: normRole,
        normalizedRole: normRole
      };
      setUser(normalizedUser);
    } catch (err) {
      console.warn('Session expired or invalid token');
      localStorage.removeItem('fbc_token');
      localStorage.removeItem('fbc_admin_token');
      localStorage.removeItem('fbc_impersonator_name');
      setToken(null);
      setUser(null);
      setIsImpersonating(false);
      setImpersonatorName(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, [token]);

  const login = (newToken: string, newUser: User) => {
    const normRole = normalizeRole(newUser?.role);
    const normalizedUser: User = {
      ...newUser,
      role: normRole,
      normalizedRole: normRole
    };
    localStorage.setItem('fbc_token', newToken);
    setToken(newToken);
    setUser(normalizedUser);
  };

  const logout = () => {
    localStorage.removeItem('fbc_token');
    localStorage.removeItem('fbc_admin_token');
    localStorage.removeItem('fbc_impersonator_name');
    setToken(null);
    setUser(null);
    setIsImpersonating(false);
    setImpersonatorName(null);
  };

  const startImpersonation = (customerToken: string, customerUser: User, adminName: string) => {
    const currentAdminToken = localStorage.getItem('fbc_token') || '';
    localStorage.setItem('fbc_admin_token', currentAdminToken);
    localStorage.setItem('fbc_impersonator_name', adminName);
    localStorage.setItem('fbc_token', customerToken);
    setToken(customerToken);
    setUser(customerUser);
    setIsImpersonating(true);
    setImpersonatorName(adminName);
  };

  const exitImpersonation = () => {
    const adminToken = localStorage.getItem('fbc_admin_token');
    if (adminToken) {
      localStorage.setItem('fbc_token', adminToken);
      setToken(adminToken);
    }
    localStorage.removeItem('fbc_admin_token');
    localStorage.removeItem('fbc_impersonator_name');
    setIsImpersonating(false);
    setImpersonatorName(null);
  };

  const refreshUser = async () => {
    await fetchUser();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        isImpersonating,
        impersonatorName,
        login,
        logout,
        refreshUser,
        startImpersonation,
        exitImpersonation
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
