/**
 * GreenBasket AI Grocery Assistant Drawer
 *
 * High-speed streaming slide-over shopping assistant connected to
 * `POST /api/ai/assistant/stream` (powered by the server-side Groq / Grok AI API).
 * Features:
 * - Strict background scroll lock + hidden scrollbar inside the drawer.
 * - Real-time word-by-word streaming with Stop, Regenerate, and Retry controls.
 * - Grounded in live products, store delivery ETAs, active coupons, and your cart.
 * - Safe formatted replies (**bold**, *italic*, clickable `COUPON` chips, lists).
 * - Single product suggestion card with real photo, stock badge, and Add button.
 * - Persistent chat history in sessionStorage.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Send,
  ShoppingBag,
  AlertCircle,
  Sparkles,
  RotateCcw,
  Copy,
  Check,
  Tag,
  RefreshCw,
  ShoppingBasket,
  ArrowUpRight,
  ArrowLeft,
  Square,
  Utensils,
  Wallet,
  MessageCircle,
  ThumbsUp,
  Package,
  BarChart3,
  Clock,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ProductRecord } from '../types/index.ts';
import { buildApiHeaders, resolveApiUrl } from '../lib/api.ts';
import { formatCurrency, getEffectiveUnitPrice } from '../lib/pricing.ts';
import { useCart } from '../context/CartContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

interface MessageEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedProducts?: ProductRecord[];
  followUpPrompts?: string[];
  appliedTip?: string;
  liked?: boolean;
}

interface AiAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
}

const STORAGE_KEY = 'greenbasket_ai_chat_v4';
const FREE_DELIVERY_THRESHOLD = 45;

const STARTER_CHIPS = [
  'Plan a $35 breakfast basket',
  'Active coupons right now?',
  'Fastest delivery store?',
  'Free delivery fee info?',
];

const QUICK_STARTERS = [
  {
    label: 'Meal Plan',
    shortDesc: 'Healthy dinner ideas',
    prompt: 'Suggest a healthy Mediterranean dinner grocery list from in-stock items.',
    icon: Utensils,
  },
  {
    label: 'Weekly Budget',
    shortDesc: '$45 free delivery basket',
    prompt: 'Plan a weekly $45 breakfast & fresh produce basket with free delivery.',
    icon: Wallet,
  },
  {
    label: 'Coupons & Deals',
    shortDesc: 'Active codes & discounts',
    prompt: 'What active promo coupons and discounted items are available right now?',
    icon: Tag,
  },
  {
    label: 'Quick Breakfast',
    shortDesc: 'Healthy picks under $30',
    prompt: 'Suggest a healthy breakfast basket under $30 from in-stock items.',
    icon: MessageCircle,
  },
];

const MANAGER_STARTERS = [
  {
    label: 'Low Stock',
    shortDesc: 'Items needing restock',
    prompt: 'Which items are low stock in my store?',
    icon: Package,
  },
  {
    label: 'Store Orders',
    shortDesc: 'Pending customer orders',
    prompt: 'How many pending store orders do I have?',
    icon: Clock,
  },
  {
    label: 'Coupons',
    shortDesc: 'Active promo codes',
    prompt: 'Active coupons right now?',
    icon: Tag,
  },
  {
    label: 'Top Deals',
    shortDesc: 'Best active markdowns',
    prompt: 'Top deals today?',
    icon: BarChart3,
  },
];

const ADMIN_STARTERS = [
  {
    label: 'Sales Summary',
    shortDesc: 'Revenue & order totals',
    prompt: 'Platform sales summary?',
    icon: BarChart3,
  },
  {
    label: 'Pending Orders',
    shortDesc: 'Orders awaiting action',
    prompt: 'Pending orders count?',
    icon: Clock,
  },
  {
    label: 'Coupons',
    shortDesc: 'Active discount codes',
    prompt: 'Active coupons right now?',
    icon: Tag,
  },
  {
    label: 'Top Deals',
    shortDesc: 'Best discounted picks',
    prompt: 'Top deals today?',
    icon: Package,
  },
];

function stripMarkdownForCopy(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/`([^`\n]+)`/g, '$1');
}

/** Safely renders inline **bold**, *italic* (including nested `CODE` chips), and clickable coupon codes. */
function renderInlineMarkdown(
  line: string,
  keyPrefix: string,
  onCopyCode: (code: string) => void
): React.ReactNode[] {
  // Ensure clean spacing when closing `*` or `**` touches the next letter (e.g. `!*Use`).
  const normalized = line.replace(/([.!?:]\*)([A-Za-z0-9])/g, '$1 $2');
  const parts = normalized.split(/(\*\*[^*]+\*\*|`[^`\n]+`|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-zinc-950">
          {renderInlineMarkdown(part.slice(2, -2), `${keyPrefix}-bi-${idx}`, onCopyCode)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      const code = part.slice(1, -1).trim();
      return (
        <button
          key={`${keyPrefix}-c-${idx}`}
          type="button"
          onClick={() => onCopyCode(code)}
          title={`Copy ${code}`}
          className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md bg-emerald-50 border border-emerald-200 font-mono text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors cursor-pointer not-italic"
        >
          {code}
        </button>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={`${keyPrefix}-i-${idx}`} className="italic text-zinc-600">
          {renderInlineMarkdown(part.slice(1, -1), `${keyPrefix}-ii-${idx}`, onCopyCode)}
        </em>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

/** Safely renders short bullet lists and paragraphs as pure React nodes. */
function FormattedAssistantText({
  text,
  isUser,
  isStreaming,
  onCopyCode,
}: {
  text: string;
  isUser: boolean;
  isStreaming?: boolean;
  onCopyCode: (code: string) => void;
}) {
  if (isUser) {
    return <p className="whitespace-pre-line">{text}</p>;
  }

  const lines = text.split(/\r?\n/).filter((l, i, arr) => {
    if (!l.trim() && (i === 0 || !arr[i - 1]?.trim())) return false;
    return true;
  });

  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyIdx: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyIdx}`} className="space-y-1.5 pl-4 list-disc marker:text-emerald-700">
        {listItems.map((item, idx) => (
          <li key={`li-${keyIdx}-${idx}`} className="leading-relaxed">
            {renderInlineMarkdown(item, `li-${keyIdx}-${idx}`, onCopyCode)}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (/^[-*•]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*•]\s+/, ''));
      return;
    }
    if (/^\d+\.\s+/.test(line)) {
      listItems.push(line.replace(/^\d+\.\s+/, ''));
      return;
    }
    flushList(idx);
    blocks.push(
      <p key={`p-${idx}`} className="leading-relaxed">
        {renderInlineMarkdown(line, `p-${idx}`, onCopyCode)}
      </p>
    );
  });

  flushList(lines.length);

  return (
    <div className="space-y-1.5">
      {blocks}
      {isStreaming && (
        <span
          className="inline-block h-3.5 w-1.5 rounded-xs bg-emerald-700 animate-pulse align-middle ml-0.5"
          aria-hidden="true"
        />
      )}
    </div>
  );
}

function loadSavedMessages(): MessageEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MessageEntry[];
    if (Array.isArray(parsed)) {
      return parsed.filter((m) => m.id !== 'welcome' && m.text.trim().length > 0);
    }
  } catch {
    // Ignore storage read issues
  }
  return [];
}

export function AiAssistantDrawer({ open, onClose }: AiAssistantDrawerProps) {
  const { user } = useAuth();
  const { items: cartItems, totals, addToCart, isInCart } = useCart();
  const { showToast } = useToast();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageEntry[]>(loadSavedMessages);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const wasOpenRef = useRef(false);

  // Save chat history (skip empty transient streaming placeholders).
  useEffect(() => {
    try {
      const persistable = messages
        .filter((m) => m.text.trim().length > 0)
        .slice(-20);
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
    } catch {
      // Ignore storage quota issues
    }
  }, [messages]);

  // Strict background page scroll lock while the drawer is open.
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.overscrollBehavior = 'none';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 180);

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overscrollBehavior = prevBodyOverscroll;
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  // Smart scroll: ALWAYS show the top greeting on welcome screen; scroll down only for active chat.
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    const el = scrollRef.current;
    if (!el) return;

    const justOpened = !wasOpenRef.current;
    wasOpenRef.current = true;

    if (messages.length === 0 && !loading) {
      el.scrollTop = 0;
      return;
    }

    if (justOpened) {
      el.scrollTop = el.scrollHeight;
      return;
    }

    el.scrollTo({
      top: el.scrollHeight,
      behavior: streamingMsgId ? 'auto' : 'smooth',
    });
  }, [messages, loading, open, streamingMsgId]);

  // Abort any in-flight stream on unmount.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const freeDeliveryGap = useMemo(
    () => Math.max(0, FREE_DELIVERY_THRESHOLD - totals.subtotal),
    [totals.subtotal]
  );

  const handleStopGenerating = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setStreamingMsgId(null);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Copied "${code}"`, 'success');
    } catch {
      showToast('Could not copy coupon code.', 'error');
    }
  };

  const sendMessage = async (textToSend: string, options?: { reuseLastUserBubble?: boolean; replaceLastAssistant?: boolean }) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let baseHistory = messages;
    if (options?.replaceLastAssistant && baseHistory.length > 0 && baseHistory[baseHistory.length - 1].role === 'assistant') {
      baseHistory = baseHistory.slice(0, -1);
    }

    const historyWithUser = options?.reuseLastUserBubble || options?.replaceLastAssistant
      ? baseHistory
      : [
          ...baseHistory,
          {
            id: `u-${Date.now()}`,
            role: 'user' as const,
            text: trimmed,
          },
        ];

    const assistantId = `a-${Date.now()}`;
    setMessages([
      ...historyWithUser,
      {
        id: assistantId,
        role: 'assistant',
        text: '',
      },
    ]);

    if (!options?.reuseLastUserBubble && !options?.replaceLastAssistant) {
      setInput('');
    }
    setErrorMsg(null);
    setLastFailedPrompt(null);
    setLoading(true);
    setStreamingMsgId(assistantId);

    const requestBody = JSON.stringify({
      message: trimmed,
      history: historyWithUser
        .filter((m) => m.id !== 'welcome' && m.text.trim())
        .slice(-4)
        .map((m) => ({ role: m.role, text: m.text })),
      cartItems: cartItems.map((c) => ({
        productId: c.productId,
        quantity: c.quantity,
      })),
    });

    try {
      const response = await fetch(resolveApiUrl('/api/ai/assistant/stream'), {
        method: 'POST',
        headers: buildApiHeaders({ body: requestBody }),
        credentials: 'include',
        body: requestBody,
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const errData = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(errData?.message || `Request failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';
      let currentEvent = 'message';
      let streamedText = '';

      const processLine = (rawLine: string) => {
        const line = rawLine.trim();
        if (!line) {
          currentEvent = 'message';
          return;
        }
        if (line.startsWith('event:')) {
          currentEvent = line.slice(6).trim();
          return;
        }
        if (!line.startsWith('data:')) return;
        const payloadStr = line.slice(5).trim();
        if (!payloadStr) return;

        let payload: {
          type?: string;
          text?: string;
          message?: string;
          suggestedProducts?: ProductRecord[];
          followUpPrompts?: string[];
          appliedTip?: string;
        };
        try {
          payload = JSON.parse(payloadStr);
        } catch {
          return;
        }

        const evtType = payload.type || currentEvent;
        if (evtType === 'delta' && typeof payload.text === 'string') {
          streamedText += payload.text;
          const snapshot = streamedText;
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, text: snapshot } : m))
          );
        } else if (evtType === 'meta') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    suggestedProducts: payload.suggestedProducts ?? [],
                    followUpPrompts: payload.followUpPrompts ?? [],
                    appliedTip: payload.appliedTip,
                  }
                : m
            )
          );
        } else if (evtType === 'error') {
          throw new Error(payload.message || 'Unable to reach AI Grocery Assistant right now.');
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const lines = sseBuffer.split(/\r?\n/);
        sseBuffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          processLine(rawLine);
        }
      }

      // Flush any trailing line left in sseBuffer when stream ends.
      sseBuffer += decoder.decode();
      if (sseBuffer.trim()) {
        for (const rawLine of sseBuffer.split(/\r?\n/)) {
          processLine(rawLine);
        }
      }

      // Automatic fallback to standard JSON endpoint if a proxy buffered/dropped the stream.
      if (!streamedText.trim() && !controller.signal.aborted) {
        const fallbackResp = await fetch(resolveApiUrl('/api/ai/assistant'), {
          method: 'POST',
          headers: buildApiHeaders({ body: requestBody }),
          credentials: 'include',
          body: requestBody,
          signal: controller.signal,
        });
        const fallbackData = (await fallbackResp.json().catch(() => null)) as {
          reply?: string;
          message?: string;
          suggestedProducts?: ProductRecord[];
          followUpPrompts?: string[];
          appliedTip?: string;
        } | null;

        if (!fallbackResp.ok || !fallbackData?.reply?.trim()) {
          throw new Error(
            fallbackData?.message || 'Unable to reach AI Grocery Assistant right now.'
          );
        }

        streamedText = fallbackData.reply;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  text: fallbackData.reply || '',
                  suggestedProducts: fallbackData.suggestedProducts ?? [],
                  followUpPrompts: fallbackData.followUpPrompts ?? [],
                  appliedTip: fallbackData.appliedTip,
                }
              : m
          )
        );
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        // User stopped streaming; keep any text already streamed, or remove blank bubble.
        setMessages((prev) =>
          prev.filter((m) => !(m.id === assistantId && !m.text.trim()))
        );
        return;
      }
      setMessages((prev) =>
        prev.filter((m) => !(m.id === assistantId && !m.text.trim()))
      );
      setErrorMsg((err as Error).message || 'Could not reach the AI assistant. Please try again.');
      setLastFailedPrompt(trimmed);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setLoading(false);
      setStreamingMsgId(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleResetChat = () => {
    handleStopGenerating();
    setMessages([]);
    setErrorMsg(null);
    setLastFailedPrompt(null);
    setInput('');
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    showToast('Started a fresh chat.', 'info');
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(stripMarkdownForCopy(text));
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      showToast('Could not copy text.', 'error');
    }
  };

  const handleToggleLike = (id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, liked: !m.liked } : m))
    );
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser || loading) return;
    void sendMessage(lastUser.text, { replaceLastAssistant: true });
  };

  const handleSingleAdd = (prod: ProductRecord) => {
    const ok = addToCart(prod, 1);
    if (!ok && prod.stock > 0 && !isInCart(prod._id)) {
      onClose();
    }
  };

  const latestAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;
  const hasUserMessages = messages.some((m) => m.role === 'user');
  const rawFirstName = user?.name?.trim().split(/\s+/)[0] || '';
  const firstName =
    user?.role === 'admin' && rawFirstName.toLowerCase() === 'platform'
      ? 'Admin'
      : rawFirstName;
  const roleSubtitle =
    user?.role === 'manager'
      ? 'My Store · Orders · Coupons'
      : user?.role === 'admin'
      ? 'Catalog · Analytics · Stores'
      : 'Catalog · Orders · Coupons';
  const roleStarters = useMemo(() => {
    if (user?.role === 'manager') return MANAGER_STARTERS;
    if (user?.role === 'admin') return ADMIN_STARTERS;
    return QUICK_STARTERS;
  }, [user?.role]);

  const starterChips = useMemo(() => {
    if (user?.role === 'manager') {
      return [
        'Low stock in my store?',
        'Pending store orders?',
        'Active coupons right now?',
        'Fastest delivery store?',
      ];
    }
    if (user?.role === 'admin') {
      return [
        'Platform sales summary?',
        'Pending orders count?',
        'Active coupons right now?',
        'Top deals today?',
      ];
    }
    if (user) {
      return [
        'Where is my latest order?',
        'Plan a $35 breakfast basket',
        'Active coupons right now?',
        'Fastest delivery store?',
      ];
    }
    return STARTER_CHIPS;
  }, [user]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 overscroll-none">
          {/* Lightweight click-outside backdrop prevents wheel/touch chaining behind popup */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            onWheel={(e) => e.preventDefault()}
            onTouchMove={(e) => e.preventDefault()}
            className="fixed inset-0 bg-zinc-950/25 sm:bg-zinc-950/10 backdrop-blur-[1px] sm:backdrop-blur-none touch-none overscroll-none"
            aria-hidden="true"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="GreenBasket AI Grocery Shopping Assistant"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="fixed bottom-3 inset-x-3 sm:inset-x-auto sm:right-5 sm:bottom-5 z-10 sm:w-[392px] h-[min(580px,84dvh)] sm:h-[min(640px,calc(100dvh-2.5rem))] bg-[#FAF9F6] border border-zinc-200/90 rounded-2xl flex flex-col shadow-2xl shadow-emerald-950/20 overscroll-contain overflow-hidden origin-bottom-right"
          >
            {/* Compact Header */}
            <div className="shrink-0 px-3.5 py-2.5 bg-emerald-950 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {messages.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title="Back to quick ideas"
                    aria-label="Back to quick ideas"
                    className="h-7 w-7 rounded-lg bg-emerald-900/70 border border-emerald-800 flex items-center justify-center text-emerald-100 hover:bg-emerald-800 transition-colors shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-800/90 border border-emerald-700/80 shrink-0">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-200" aria-hidden="true" />
                  </span>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-display text-sm font-semibold leading-tight truncate">
                      GreenBasket AI
                    </h2>
                    <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-[10px] text-emerald-200/90 truncate">
                    {roleSubtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title="Start new chat"
                    aria-label="Start new AI chat"
                    className="h-7 w-7 rounded-lg bg-emerald-900/70 border border-emerald-800 flex items-center justify-center text-emerald-100 hover:bg-emerald-800 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close AI Grocery Assistant"
                  className="h-7 w-7 rounded-lg bg-emerald-900/70 border border-emerald-800 flex items-center justify-center text-emerald-100 hover:bg-emerald-800 transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Scrollable Messages Area — hidden scrollbar + strict overscroll containment */}
            <div
              ref={scrollRef}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar px-3 py-3 space-y-2.5"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isThisStreaming = streamingMsgId === msg.id;
                if (!isUser && !msg.text.trim() && isThisStreaming) {
                  return null;
                }

                const topSuggested = (msg.suggestedProducts ?? []).slice(0, 3);
                const addableSuggested = topSuggested.filter(
                  (p) => p.stock > 0 && !isInCart(p._id)
                );

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[94%] break-words rounded-2xl px-3 py-2 text-[12.5px] leading-snug shadow-xs ${
                        isUser
                          ? 'bg-emerald-900 text-white rounded-br-sm'
                          : 'bg-white border border-zinc-200/90 text-zinc-800 rounded-bl-sm'
                      }`}
                    >
                      <FormattedAssistantText
                        text={msg.text}
                        isUser={isUser}
                        isStreaming={isThisStreaming}
                        onCopyCode={(code) => void handleCopyCode(code)}
                      />

                      {!isUser && msg.id !== 'welcome' && !isThisStreaming && (
                        <div className="mt-2 pt-1.5 border-t border-zinc-100 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => void handleCopy(msg.id, msg.text)}
                              aria-label="Copy reply"
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-emerald-900 transition-colors cursor-pointer"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                                  <span className="text-emerald-700">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            {msg.id === latestAssistantId && hasUserMessages && !loading && (
                              <button
                                type="button"
                                onClick={handleRegenerate}
                                aria-label="Regenerate reply"
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-emerald-900 transition-colors cursor-pointer"
                              >
                                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                                <span>Retry</span>
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleLike(msg.id)}
                            aria-label="Mark reply helpful"
                            className={`inline-flex items-center gap-1 text-[11px] transition-colors cursor-pointer ${
                              msg.liked
                                ? 'text-emerald-700 font-semibold'
                                : 'text-zinc-400 hover:text-emerald-800'
                            }`}
                          >
                            <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Matched product suggestion cards (up to 3) */}
                    {topSuggested.length > 0 && (
                      <div className="mt-2 w-full space-y-1.5">
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-zinc-500">
                            {topSuggested.length > 1 ? 'Suggested items' : 'Suggested item'}
                          </p>
                          {addableSuggested.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                addableSuggested.forEach((p) => {
                                  addToCart(p, 1);
                                });
                              }}
                              className="text-[10.5px] font-semibold text-emerald-800 hover:text-emerald-950 hover:underline cursor-pointer"
                            >
                              Add all ({addableSuggested.length})
                            </button>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          {topSuggested.map((prod) => {
                            const effective = getEffectiveUnitPrice(prod);
                            const hasDiscount =
                              prod.discountedPrice !== null && prod.discountedPrice < prod.regularPrice;
                            const added = isInCart(prod._id);

                            return (
                              <div
                                key={prod._id}
                                className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-zinc-200 hover:border-emerald-300 transition-colors"
                              >
                                <Link
                                  to={`/products/${prod._id}`}
                                  onClick={onClose}
                                  className="h-10 w-10 rounded-lg overflow-hidden bg-zinc-100 shrink-0"
                                >
                                  <img
                                    src={prod.imageUrl}
                                    alt={prod.name}
                                    className="h-full w-full object-cover"
                                  />
                                </Link>

                                <div className="min-w-0 flex-1">
                                  <Link
                                    to={`/products/${prod._id}`}
                                    onClick={onClose}
                                    className="text-xs font-semibold text-zinc-900 hover:text-emerald-900 flex items-center gap-1 truncate"
                                  >
                                    <span className="truncate">{prod.name}</span>
                                    <ArrowUpRight className="h-3 w-3 text-zinc-400 shrink-0" aria-hidden="true" />
                                  </Link>
                                  <p className="text-[11px] text-zinc-500 truncate">
                                    {prod.storeName} · {prod.unit}
                                  </p>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                                      {formatCurrency(effective)}
                                    </span>
                                    {hasDiscount && (
                                      <span className="font-mono text-[10px] text-zinc-400 line-through tabular-nums">
                                        {formatCurrency(prod.regularPrice)}
                                      </span>
                                    )}
                                    {prod.stock > 0 && prod.stock <= 8 && (
                                      <span className="text-[10px] font-medium text-amber-700">
                                        · {prod.stock} left
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  disabled={prod.stock <= 0 || added}
                                  onClick={() => handleSingleAdd(prod)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 transition-colors cursor-pointer ${
                                    added
                                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 cursor-default'
                                      : prod.stock <= 0
                                      ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
                                      : 'bg-emerald-900 text-white hover:bg-emerald-800'
                                  }`}
                                >
                                  {added ? (
                                    <>
                                      <Check className="h-3 w-3" aria-hidden="true" />
                                      <span>In Cart</span>
                                    </>
                                  ) : (
                                    <>
                                      <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                                      <span>{prod.stock > 0 ? 'Add' : 'Out'}</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Follow-up prompt chips */}
                    {!isUser &&
                      msg.id === latestAssistantId &&
                      !loading &&
                      msg.followUpPrompts &&
                      msg.followUpPrompts.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {msg.followUpPrompts.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => void sendMessage(chip)}
                              className="text-left text-[11.5px] font-medium text-emerald-950 bg-emerald-50/90 border border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 rounded-full px-3 py-1 transition-colors cursor-pointer"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>
                );
              })}

              {/* Sleek Empty-State Launcher (no bulky intro bullet bubble) */}
              {messages.length === 0 && !loading && (
                <div className="pt-2 space-y-4">
                  <div className="text-center px-2 pt-2 pb-1">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-950 text-emerald-200 shadow-sm shadow-emerald-950/20 mb-2.5">
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-[17px] font-semibold text-zinc-900 leading-tight">
                      {firstName ? `Hi, ${firstName}!` : 'How can I help you shop?'}
                    </h3>
                    <p className="text-[11.5px] text-zinc-500 mt-1">
                      {user?.role === 'manager'
                        ? 'Your store stock, orders, coupons & deals'
                        : user?.role === 'admin'
                        ? 'Platform sales, orders, stores & coupons'
                        : 'Products, deals, delivery ETAs, or your orders'}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 px-0.5">
                      Quick ideas
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {roleStarters.map((q) => {
                        const Icon = q.icon;
                        return (
                          <button
                            key={q.label}
                            type="button"
                            onClick={() => void sendMessage(q.prompt)}
                            className="group text-left rounded-xl bg-white border border-zinc-200/90 hover:border-emerald-600 hover:shadow-sm p-2.5 transition-all cursor-pointer"
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-50 text-emerald-900 group-hover:bg-emerald-900 group-hover:text-white transition-colors shrink-0">
                                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                              <span className="text-[11.5px] font-semibold text-zinc-900 truncate">
                                {q.label}
                              </span>
                            </div>
                            <span className="text-[10px] text-zinc-500 line-clamp-1 block">
                              {q.shortDesc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-center gap-1.5 pt-0.5">
                    {starterChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => void sendMessage(chip)}
                        className="text-[11px] font-medium text-emerald-950 bg-emerald-50/90 border border-emerald-200/80 hover:bg-emerald-100 hover:border-emerald-300 rounded-full px-3 py-1 transition-colors cursor-pointer"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Initial waiting indicator before the first token streams in */}
              {loading &&
                streamingMsgId &&
                !messages.find((m) => m.id === streamingMsgId)?.text.trim() && (
                  <div
                    role="status"
                    aria-label="Generating reply"
                    className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-2xl rounded-bl-sm px-3.5 py-2.5 w-fit shadow-xs"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-700 animate-bounce [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-700 animate-bounce [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-700 animate-bounce" />
                  </div>
                )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-900 space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(lastFailedPrompt, { reuseLastUserBubble: true })}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-red-200 text-red-800 font-semibold hover:bg-red-100 cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Cart awareness quick strip */}
            {cartItems.length > 0 && (
              <div className="shrink-0 px-3 py-2 bg-emerald-50/80 border-t border-emerald-100 flex items-center justify-between gap-2 text-[11.5px]">
                <span className="flex items-center gap-1.5 text-emerald-950 font-medium truncate">
                  <ShoppingBasket className="h-3.5 w-3.5 text-emerald-800 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {totals.totalQuantity} items · {formatCurrency(totals.subtotal)}
                  </span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void sendMessage(
                        freeDeliveryGap > 0
                          ? `I have ${totals.totalQuantity} items worth $${totals.subtotal.toFixed(
                              2
                            )} in my cart. Suggest affordable items to reach $${FREE_DELIVERY_THRESHOLD} free delivery.`
                          : 'Give me a quick meal recipe I can make using the items currently in my cart.'
                      )
                    }
                    disabled={loading}
                    className="text-emerald-900 font-medium hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {freeDeliveryGap > 0
                      ? `+$${freeDeliveryGap.toFixed(2)} free`
                      : 'Recipe'}
                  </button>
                  <Link
                    to="/cart"
                    onClick={onClose}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-900 text-white px-2 py-1 text-[10.5px] font-semibold hover:bg-emerald-800 transition-colors"
                  >
                    <span>Cart</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}

            {/* Compact Input Form */}
            <form
              onSubmit={handleSubmit}
              autoComplete="off"
              className="shrink-0 px-2.5 py-2 bg-white border-t border-zinc-200"
            >
              <div className="flex items-center gap-1.5">
                <label htmlFor="ai-grocery-input" className="sr-only">
                  Ask GreenBasket AI
                </label>
                <input
                  ref={inputRef}
                  id="ai-grocery-input"
                  name="gb-ai-prompt"
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  data-lpignore="true"
                  data-1p-ignore="true"
                  maxLength={600}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about groceries, meals, coupons..."
                  className="flex-1 min-w-0 h-9 rounded-xl border border-zinc-300 bg-[#FAF9F6] px-3 text-[12.5px] text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-emerald-800 transition-colors"
                />

                {loading ? (
                  <button
                    type="button"
                    onClick={handleStopGenerating}
                    aria-label="Stop generating"
                    title="Stop"
                    className="h-9 w-9 rounded-xl bg-zinc-900 text-white flex items-center justify-center hover:bg-zinc-700 transition-colors shrink-0 cursor-pointer"
                  >
                    <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Send message to AI assistant"
                    className="h-9 w-9 rounded-xl bg-emerald-900 text-white flex items-center justify-center hover:bg-emerald-800 disabled:bg-zinc-200 disabled:text-zinc-400 transition-colors shrink-0 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
