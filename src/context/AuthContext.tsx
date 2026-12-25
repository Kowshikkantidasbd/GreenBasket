/**
 * Authentication Context
 *
 * Loads the current session and auth provider capabilities in a single
 * `/api/auth/bootstrap` request and exposes login, register, demo sign-in,
 * Google Sign-In, admin claim, profile update, and logout helpers.
 */

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { PublicUser, UserRole } from '../types/index.ts';
import { apiFetch, resolveApiUrl, setInMemoryToken } from '../lib/api.ts';

interface AuthContextValue {
  user: PublicUser | null;
  authLoading: boolean;
  adminClaimed: boolean;
  googleOAuthConfigured: boolean;
  redirectToLogin: () => void;
  refreshAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<PublicUser>;
  register: (payload: {
    name: string;
    email: string;
    photoUrl: string;
    password: string;
    role: 'customer' | 'manager';
    storeName?: string;
    autoSignIn?: boolean;
  }) => Promise<PublicUser>;
  googleLogin: (payload?: {
    name?: string;
    email?: string;
    role?: 'customer' | 'manager';
    mode?: 'login' | 'register';
  }) => Promise<PublicUser | null>;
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
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminClaimed, setAdminClaimed] = useState(true);
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState(false);
  const authEpochRef = useRef(0);

  const redirectToLogin = useCallback(() => {
    navigate('/login', {
      state: { from: location.pathname + location.search },
    });
  }, [location.pathname, location.search, navigate]);

  const refreshAuth = useCallback(async () => {
    const startEpoch = authEpochRef.current;
    try {
      const res = await apiFetch<{
        user: PublicUser | null;
        adminClaimed: boolean;
        googleOAuthConfigured: boolean;
      }>('/api/auth/bootstrap');
      if (authEpochRef.current !== startEpoch) return;
      setAdminClaimed(Boolean(res.adminClaimed));
      setGoogleOAuthConfigured(Boolean(res.googleOAuthConfigured));
      if (!res.user) {
        setInMemoryToken(null);
      }
      setUser(res.user ?? null);
    } catch {
      if (authEpochRef.current !== startEpoch) return;
      setUser((prev) => prev ?? null);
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
    authEpochRef.current += 1;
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
      autoSignIn?: boolean;
    }) => {
      const shouldAutoSignIn = payload.autoSignIn !== false;
      const res = await apiFetch<{ user: PublicUser; token?: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (shouldAutoSignIn && res.token) {
        authEpochRef.current += 1;
        setInMemoryToken(res.token);
        setUser(res.user);
      }
      return res.user;
    },
    []
  );

  const googleLogin = useCallback(
    async (payload?: {
      name?: string;
      email?: string;
      role?: 'customer' | 'manager';
      mode?: 'login' | 'register';
    }) => {
      const role = payload?.role === 'manager' ? 'manager' : 'customer';
      const mode = payload?.mode === 'register' ? 'register' : 'login';
      const startUrl = resolveApiUrl(
        `/api/auth/google/start?role=${encodeURIComponent(role)}&mode=${encodeURIComponent(mode)}&openerOrigin=${encodeURIComponent(window.location.origin)}`
      );
      const expectedPopupOrigin = new URL(startUrl, window.location.origin).origin;

      const width = 520;
      const height = 640;
      const left = window.screenX + Math.max(0, (window.outerWidth - width) / 2);
      const top = window.screenY + Math.max(0, (window.outerHeight - height) / 2);
      const popup = window.open(
        startUrl,
        'greenbasket_google_oauth',
        `width=${width},height=${height},left=${Math.round(left)},top=${Math.round(top)},scrollbars=yes,resizable=yes`
      );

      if (!popup) {
        throw new Error('Please allow popups for this site to sign in with Google.');
      }

      return await new Promise<PublicUser | null>((resolve, reject) => {
        let settled = false;
        let pollTimer: number | null = null;

        const cleanup = () => {
          window.removeEventListener('message', handleMessage);
          if (pollTimer !== null) {
            window.clearInterval(pollTimer);
            pollTimer = null;
          }
        };

        const finishWithBootstrap = async (silentIfMissing: boolean) => {
          try {
            const boot = await apiFetch<{
              user: PublicUser | null;
              adminClaimed: boolean;
              googleOAuthConfigured: boolean;
            }>('/api/auth/bootstrap');
            setAdminClaimed(Boolean(boot.adminClaimed));
            setGoogleOAuthConfigured(Boolean(boot.googleOAuthConfigured));
            if (boot.user) {
              setUser(boot.user);
              resolve(boot.user);
            } else if (silentIfMissing) {
              resolve(null);
            } else {
              reject(
                new Error(
                  'Google sign-in completed, but session cookies were blocked by your browser. Please allow third-party cookies or open the app directly.'
                )
              );
            }
          } catch (err) {
            if (silentIfMissing) resolve(null);
            else reject(err);
          }
        };

        const handleMessage = (event: MessageEvent) => {
          if (event.origin !== expectedPopupOrigin && event.origin !== window.location.origin) {
            return;
          }
          if (event.source !== popup) return;
          if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
            if (settled) return;
            settled = true;
            cleanup();
            const token = typeof event.data?.token === 'string' ? event.data.token : '';
            const passedUser = event.data?.user as PublicUser | undefined;
            if (token) {
              setInMemoryToken(token);
            }
            if (passedUser && passedUser._id && passedUser.email) {
              authEpochRef.current += 1;
              setUser(passedUser);
              setGoogleOAuthConfigured(true);
              resolve(passedUser);
              return;
            }
            void finishWithBootstrap(false);
          } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
            if (settled) return;
            settled = true;
            cleanup();
            reject(new Error(event.data?.error || 'Google sign-in failed.'));
          }
        };

        window.addEventListener('message', handleMessage);

        // Handle manual popup close or strict COOP severing window.opener
        pollTimer = window.setInterval(() => {
          if (!popup.closed || settled) return;
          settled = true;
          cleanup();
          void finishWithBootstrap(true);
        }, 450);
      });
    },
    []
  );

  const claimAdmin = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const res = await apiFetch<{ user: PublicUser; token: string }>('/api/auth/claim-admin', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      authEpochRef.current += 1;
      setInMemoryToken(res.token);
      setUser(res.user);
      setAdminClaimed(true);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    // Clear client session immediately (0ms perceived logout) and invalidate any in-flight refreshAuth
    authEpochRef.current += 1;
    setInMemoryToken(null);
    setUser(null);

    // Clear HttpOnly session cookie on server in the background without blocking UI
    void apiFetch('/api/auth/logout', { method: 'POST', keepalive: true }).catch(() => {
      // Session is already cleared locally; ignore transient network errors on sign-out
    });
  }, []);

  const updateProfile = useCallback(
    async (payload: {
      name: string;
      photoUrl: string;
      coverPhotoUrl?: string;
      phone: string;
      address: string;
    }) => {
      const res = await apiFetch<{ user: PublicUser; token?: string }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (res.token) {
        setInMemoryToken(res.token);
      }
      authEpochRef.current += 1;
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
        redirectToLogin,
        refreshAuth,
        login,
        register,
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
