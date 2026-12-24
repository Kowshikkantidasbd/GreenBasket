import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useToast, type NotificationItem } from '../context/ToastContext.tsx';

function formatRelativeTime(isoDate: string): string {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function VariantIcon({ variant }: { variant: NotificationItem['variant'] }) {
  if (variant === 'success') {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/70 shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    );
  }
  if (variant === 'error') {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-red-600 border border-red-200/70 shrink-0">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 border border-zinc-200/70 shrink-0">
      <Info className="h-3.5 w-3.5" aria-hidden="true" />
    </span>
  );
}

export function NotificationCenter() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearNotifications } = useToast();
  const [open, setOpen] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const prevUnreadRef = useRef(unreadCount);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (unreadCount > prevUnreadRef.current) {
      setPulseKey((k) => k + 1);
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const badgeLabel = unreadCount > 9 ? '9+' : String(unreadCount);

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <motion.button
        key={pulseKey}
        type="button"
        initial={pulseKey > 0 ? { rotate: -10, scale: 1.08 } : false}
        animate={{ rotate: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next && unreadCount > 0) {
            markAllAsRead();
          }
        }}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        data-testid="navbar-notifications-btn"
        className={`relative inline-flex items-center justify-center h-9 w-9 sm:h-9 sm:w-9 rounded-lg border transition-colors cursor-pointer ${
          open
            ? 'bg-emerald-900 border-emerald-900 text-white'
            : 'bg-white border-zinc-200 text-zinc-700 hover:border-emerald-800/40 hover:text-emerald-900'
        }`}
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            data-testid="navbar-notifications-badge"
            className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 inline-flex items-center justify-center rounded-full bg-emerald-600 text-white font-mono text-[10px] font-semibold leading-none ring-2 ring-[#FAF9F6] tabular-nums"
          >
            {badgeLabel}
          </span>
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            role="dialog"
            aria-label="Activity notifications"
            className="fixed sm:absolute left-3.5 right-3.5 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 w-auto sm:w-96 rounded-2xl border border-zinc-200 bg-white shadow-xl shadow-zinc-900/10 overflow-hidden z-50"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-100 bg-[#FAF9F6]/80">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-sm font-semibold text-zinc-900 truncate">Notifications</h2>
                {unreadCount > 0 && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-mono text-[10px] font-semibold tabular-nums">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {notifications.length > 0 && (
                <div className="flex items-center gap-1 shrink-0">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      title="Mark all as read"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Read all</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      clearNotifications();
                    }}
                    title="Clear all notifications"
                    aria-label="Clear all notifications"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-zinc-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear all</span>
                  </button>
                </div>
              )}
            </div>

            {/* Body */}
            <div className="max-h-80 overflow-y-auto no-scrollbar divide-y divide-zinc-100">
              {notifications.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <span className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                    <Bell className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-medium text-zinc-900">You&apos;re all caught up</p>
                  <p className="text-xs text-zinc-500 mt-1 max-w-[240px] mx-auto leading-relaxed">
                    Updates from your cart, orders, profile changes, and actions will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => markAsRead(item.id)}
                    className={`w-full text-left flex items-start gap-3 px-4 py-3 transition-colors cursor-pointer ${
                      item.read ? 'bg-white hover:bg-zinc-50/80' : 'bg-emerald-50/45 hover:bg-emerald-50/70'
                    }`}
                  >
                    <VariantIcon variant={item.variant} />
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-xs leading-relaxed break-words ${
                          item.read ? 'text-zinc-600' : 'text-zinc-900 font-medium'
                        }`}
                      >
                        {item.message}
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-1">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </div>
                    {!item.read && (
                      <span
                        className="mt-2 h-2 w-2 rounded-full bg-emerald-600 shrink-0"
                        aria-label="Unread"
                      />
                    )}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
