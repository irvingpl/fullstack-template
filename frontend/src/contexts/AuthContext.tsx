'use client';

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { User } from '@/types';
import { api, saveTokens, clearTokens, getRefreshToken } from '@/lib/api';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (accessToken: string, refreshToken: string, user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) api.auth.logout(refreshToken).catch(() => null);
    clearTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');

    if (!accessToken && !refreshToken) { setIsLoading(false); return; }

    api.auth.me()
      .then(({ user }) => setUser(user))
      .catch(async () => {
        if (refreshToken) {
          try {
            const { accessToken: a, refreshToken: r } = await api.auth.refresh(refreshToken);
            saveTokens(a, r);
            const { user } = await api.auth.me();
            setUser(user);
          } catch { clearTokens(); }
        } else { clearTokens(); }
      })
      .finally(() => setIsLoading(false));

    const handleForceLogout = () => setUser(null);
    window.addEventListener('auth:logout', handleForceLogout);
    return () => window.removeEventListener('auth:logout', handleForceLogout);
  }, []);

  function login(accessToken: string, refreshToken: string, newUser: User) {
    saveTokens(accessToken, refreshToken);
    setUser(newUser);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
