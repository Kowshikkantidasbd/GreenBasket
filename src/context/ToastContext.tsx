import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { apiFetch } from '../lib/api.ts';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

export interface NotificationItem {
  id: string;
  message: string;
  variant: ToastVariant;
  createdAt: string;
  read: boolean;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
  notifications: NotificationItem[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
  bindNotificationUser: (userId: string | null) => void;
}

const STORAGE_KEY_PREFIX = 'gb_notifications_v1';
const MAX_NOTIFICATIONS = 25;
const DEDUPE_WINDOW_MS = 10_000;
const NOTIFICATION_POLL_MS = 15_000;

function getStorageKey(userId: string | null): string {
  return userId ? `${STORAGE_KEY_PREFIX}:${userId}` : STORAGE_KEY_PREFIX;
}

function isTransientAuthError(message: string): boolean {
  return /^authentication required\b/i.test(message.trim());
}

function isValidNotification(item: unknown): item is NotificationItem {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.message === 'string' &&
    typeof candidate.createdAt === 'string' &&
    (candidate.variant === 'success' || candidate.variant === 'error' || candidate.variant === 'info')
  );
}

function loadStoredNotifications(userId: string | null = null): NotificationItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidNotification)
      .filter((item) => !(item.variant === 'error' && isTransientAuthError(item.message)))
      .slice(0, MAX_NOTIFICATIONS);
  } catch {
    return [];
  }
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadStoredNotifications(null)
  );
  const syncedUserIdRef = useRef<string | null>(null);
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const fetchEpochRef = useRef(0);
  const lastShownRef = useRef<Map<string, number>>(new Map());
  const knownServerIdsRef = useRef<Set<string>>(new Set());
  const hydratedUserRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        getStorageKey(syncedUserIdRef.current),
        JSON.stringify(notifications.slice(0, MAX_NOTIFICATIONS))
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [notifications]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToastBanner = useCallback((message: string, variant: ToastVariant = 'info') => {
    const trimmed = String(message || '').trim();
    if (!trimmed) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => {
      const withoutDup = prev.filter((t) => !(t.message === trimmed && t.variant === variant));
      return [...withoutDup.slice(-2), { id, message: trimmed, variant }];
    });
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const fetchServerNotifications = useCallback(
    (userId: string, epoch: number) => {
      void apiFetch<{ notifications: NotificationItem[] }>('/api/notifications')
        .then((res) => {
          if (fetchEpochRef.current !== epoch || syncedUserIdRef.current !== userId) return;
          const remote = Array.isArray(res.notifications)
            ? res.notifications
                .filter(isValidNotification)
                .filter((item) => !(item.variant === 'error' && isTransientAuthError(item.message)))
            : [];

          const isInitialSync = hydratedUserRef.current !== userId;
          const newUnread: NotificationItem[] = [];
          for (const item of remote) {
            if (!knownServerIdsRef.current.has(item.id)) {
              knownServerIdsRef.current.add(item.id);
              if (!isInitialSync && !item.read) {
                newUnread.push(item);
              }
            }
          }
          hydratedUserRef.current = userId;

          if (remote.length > 0) {
            setNotifications((prev) => {
              const byId = new Map<string, NotificationItem>();
              for (const item of [...remote, ...prev]) {
                const existing = byId.get(item.id);
                if (!existing) {
                  byId.set(item.id, item);
                } else if (existing.read !== item.read) {
                  byId.set(item.id, { ...existing, read: existing.read || item.read });
                }
              }
              return Array.from(byId.values())
                .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
                .slice(0, MAX_NOTIFICATIONS);
            });
          }

          if (newUnread.length > 0) {
            const latest = newUnread[0];
            pushToastBanner(latest.message, latest.variant);
          }
        })
        .catch(() => {
          // Silent fallback to local cache when offline or unauthenticated
        });
    },
    [pushToastBanner]
  );

  const bindNotificationUser = useCallback(
    (userId: string | null) => {
      if (syncedUserIdRef.current === userId) return;
      syncedUserIdRef.current = userId;
      setActiveUserId(userId);
      const epoch = ++fetchEpochRef.current;
      knownServerIdsRef.current = new Set();
      hydratedUserRef.current = null;

      const scoped = loadStoredNotifications(userId);
      for (const item of scoped) {
        knownServerIdsRef.current.add(item.id);
      }
      setNotifications(scoped);

      if (!userId) return;
      fetchServerNotifications(userId, epoch);
    },
    [fetchServerNotifications]
  );

  // Poll for live seller/customer order notifications while signed in
  useEffect(() => {
    if (!activeUserId) return;
    const pollNow = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (syncedUserIdRef.current === activeUserId) {
        fetchServerNotifications(activeUserId, fetchEpochRef.current);
      }
    };
    const timer = window.setInterval(pollNow, NOTIFICATION_POLL_MS);
    window.addEventListener('focus', pollNow);
    document.addEventListener('visibilitychange', pollNow);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', pollNow);
      document.removeEventListener('visibilitychange', pollNow);
    };
  }, [activeUserId, fetchServerNotifications]);

  const showToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const trimmed = String(message || '').trim();
    if (!trimmed) return;
    const nowMs = Date.now();
    const dedupeKey = `${variant}:${trimmed}`;
    const lastTs = lastShownRef.current.get(dedupeKey) ?? 0;
    const isDuplicateInWindow = nowMs - lastTs < DEDUPE_WINDOW_MS;
    lastShownRef.current.set(dedupeKey, nowMs);

    const id = `${nowMs}-${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date(nowMs).toISOString();

    setToasts((prev) => {
      const withoutDup = prev.filter((t) => !(t.message === trimmed && t.variant === variant));
      return [...withoutDup.slice(-2), { id, message: trimmed, variant }];
    });

    const shouldPersistInBell =
      !isDuplicateInWindow && !(variant === 'error' && isTransientAuthError(trimmed));

    if (shouldPersistInBell) {
      knownServerIdsRef.current.add(id);
      setNotifications((prev) =>
        [{ id, message: trimmed, variant, createdAt: nowIso, read: false }, ...prev].slice(
          0,
          MAX_NOTIFICATIONS
        )
      );

      if (syncedUserIdRef.current) {
        void apiFetch('/api/notifications', {
          method: 'POST',
          body: JSON.stringify({ id, message: trimmed, variant, createdAt: nowIso }),
        }).catch(() => {});
      }
    }

    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (syncedUserIdRef.current) {
      void apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
      }).catch(() => {});
    }
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => (prev.some((n) => !n.read) ? prev.map((n) => ({ ...n, read: true })) : prev));
    if (syncedUserIdRef.current) {
      void apiFetch('/api/notifications/read-all', { method: 'POST' }).catch(() => {});
    }
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
    if (syncedUserIdRef.current) {
      void apiFetch('/api/notifications', { method: 'DELETE' }).catch(() => {});
    }
  }, []);

  const unreadCount = useMemo(
    () => notifications.reduce((acc, item) => acc + (item.read ? 0 : 1), 0),
    [notifications]
  );

  return (
    <ToastContext.Provider
      value={{
        showToast,
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        clearNotifications,
        bindNotificationUser,
      }}
    >
      {children}
      <div
        aria-live="polite"
        className="fixed top-[4.5rem] sm:top-20 right-3.5 sm:right-6 z-50 flex flex-col gap-2 w-[calc(100vw-1.75rem)] sm:w-96 max-w-sm pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg shadow-zinc-900/10 ${
                toast.variant === 'success'
                  ? 'bg-white border-emerald-300 text-zinc-900'
                  : toast.variant === 'error'
                  ? 'bg-white border-red-300 text-zinc-900'
                  : 'bg-white border-zinc-300 text-zinc-900'
              }`}
            >
              {toast.variant === 'success' && (
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              {toast.variant === 'error' && (
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              {toast.variant === 'info' && (
                <Info className="h-4 w-4 text-zinc-700 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="text-zinc-400 hover:text-zinc-700 p-0.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
