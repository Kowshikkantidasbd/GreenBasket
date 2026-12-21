/**
 * Authentication Context
 *
 * Loads the current session and auth provider capabilities in a single
 * `/api/auth/bootstrap` request and exposes login, register, demo sign-in,
 * Google Sign-In, admin claim, profile update, and logout helpers.
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { PublicUser, UserRole } from '../types/index.ts';
import { apiFetch, setInMemoryToken } from '../lib/api.ts';

import type { AuthPromptState } from '../components/AuthPromptModal.tsx';

interface AuthContextValue {
  user: PublicUser | null;
  authLoading: boolean;
  adminClaimed: boolean;
  googleOAuthConfigured: boolean;
  authPrompt: AuthPromptState | null;
  openAuthPrompt: (payload: Omit<AuthPromptState, 'open'>) => void;
  closeAuthPrompt: () => void;
  refreshAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<PublicUser>;
  register: (payload: {
    name: string;
    email: string;
    photoUrl: string;
    password: string;
    role: 'customer' | 'manager';
    storeName?: string;
  }) => Promise<void>;
  demoLogin: (role: 'customer' | 'manager') => Promise<PublicUser>;
  googleLogin: (payload?: { name?: string; email?: string; role?: 'customer' | 'manager' }) => Promise<PublicUser | null>;
  claimAdmin: (payload: { name: string; email: string; password: string }) => Promise<PublicUser>;
  logout: () => Promise<void>;
  updateProfile: (payload: {
    name: string;
    photoUrl: string;
    coverPhotoUrl?: string;
    phone: string;
    address: string;
  }) => Promise<PublicUser>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminClaimed, setAdminClaimed] = useState(true);
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState(false);
  const [authPrompt, setAuthPrompt] = useState<AuthPromptState | null>(null);

  const openAuthPrompt = useCallback((payload: Omit<AuthPromptState, 'open'>) => {
    setAuthPrompt({ open: true, ...payload });
  }, []);

  const closeAuthPrompt = useCallback(() => {
    setAuthPrompt(null);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await apiFetch<{
        user: PublicUser | null;
        adminClaimed: boolean;
        googleOAuthConfigured: boolean;
      }>('/api/auth/bootstrap');
      setAdminClaimed(Boolean(res.adminClaimed));
      setGoogleOAuthConfigured(Boolean(res.googleOAuthConfigured));
      setUser(res.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<{ user: PublicUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setInMemoryToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      photoUrl: string;
      password: string;
      role: 'customer' | 'manager';
      storeName?: string;
    }) => {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    []
  );

  const demoLogin = useCallback(async (role: 'customer' | 'manager') => {
    const res = await apiFetch<{ user: PublicUser; token: string }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    setInMemoryToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const googleLogin = useCallback(
    async (payload?: { name?: string; email?: string; role?: 'customer' | 'manager' }) => {
      if (googleOAuthConfigured) {
        const res = await apiFetch<{ url?: string; redirect?: boolean }>(
          '/api/better-auth/sign-in/social',
          {
            method: 'POST',
            body: JSON.stringify({
              provider: 'google',
              callbackURL: `${window.location.origin}/dashboard`,
            }),
          }
        );
        if (res.url) {
          window.location.assign(res.url);
          return null;
        }
      }

      const res = await apiFetch<{ user: PublicUser; token: string }>('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify(payload ?? {}),
      });
      setInMemoryToken(res.token);
      setUser(res.user);
      return res.user;
    },
    [googleOAuthConfigured]
  );

  const claimAdmin = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const res = await apiFetch<{ user: PublicUser; token: string }>('/api/auth/claim-admin', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setInMemoryToken(res.token);
      setUser(res.user);
      setAdminClaimed(true);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setInMemoryToken(null);
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(
    async (payload: {
      name: string;
      photoUrl: string;
      coverPhotoUrl?: string;
      phone: string;
      address: string;
    }) => {
      const res = await apiFetch<{ user: PublicUser }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setUser(res.user);
      return res.user;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        adminClaimed,
        googleOAuthConfigured,
        authPrompt,
        openAuthPrompt,
        closeAuthPrompt,
        refreshAuth,
        login,
        register,
        demoLogin,
        googleLogin,
        claimAdmin,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function getDashboardRouteForRole(_role: UserRole): string {
  return '/dashboard';
}
