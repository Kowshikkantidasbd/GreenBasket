/**
 * AI Grocery Assistant Drawer
 *
 * Slide-over chat panel connected to `POST /api/ai/assistant` (Gemini on the
 * server). Displays suggested in-stock products with one-click navigation.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Send, Loader2, ShoppingBag, AlertCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ProductRecord } from '../types/index.ts';
import { apiFetch } from '../lib/api.ts';
import { formatCurrency, getEffectiveUnitPrice } from '../lib/pricing.ts';
import { useCart } from '../context/CartContext.tsx';

interface MessageEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedProducts?: ProductRecord[];
}

interface AiAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_PROMPTS = [
  'Suggest a healthy Mediterranean dinner grocery list from in-stock items.',
  'What can I buy instead of Cave-Aged Farmhouse Cheddar if it is out of stock?',
  'Plan a weekly $50 breakfast & produce basket.',
  'Explain what 1 kg of avocados & tomatoes serves for a family of 4.',
];

export function AiAssistantDrawer({ open, onClose }: AiAssistantDrawerProps) {
  const { addToCart } = useCart();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am your GreenBasket grocery assistant. Ask me for meal-based ingredient lists, weekly shopping plans, product unit guidance, or in-stock alternatives.',
    },
  ]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: MessageEntry = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await apiFetch<{ reply: string; suggestedProducts: ProductRecord[] }>(
        '/api/ai/assistant',
        {
          method: 'POST',
          body: JSON.stringify({
            message: trimmed,
            history: nextHistory
              .filter((m) => m.id !== 'welcome')
              .map((m) => ({ role: m.role, text: m.text })),
          }),
        }
      );

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          suggestedProducts: res.suggestedProducts,
        },
      ]);
    } catch (err) {
      setErrorMsg((err as Error).message || 'Could not get a response from the AI assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[1px]"
            aria-hidden="true"
          />

          <motion.aside
            role="dialog"
            aria-label="GreenBasket AI Grocery Shopping Assistant"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 w-full max-w-md bg-[#FAF9F6] border-l border-zinc-200 flex flex-col h-full shadow-xl"
          >
            <div className="px-5 py-4 bg-white border-b border-zinc-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-zinc-900">
                  GreenBasket Grocery AI
                </h2>
                <p className="text-xs text-zinc-500">
                  Meal ideas, unit guidance & live store recommendations
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close AI Grocery Assistant"
                className="h-9 w-9 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-emerald-900 text-white'
                        : 'bg-white border border-zinc-200 text-zinc-800'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.suggestedProducts && msg.suggestedProducts.length > 0 && (
                    <div className="mt-2.5 w-full space-y-2">
                      <p className="text-xs font-medium text-zinc-500">Suggested from catalog:</p>
                      {msg.suggestedProducts.map((prod) => (
                        <div
                          key={prod._id}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white border border-zinc-200"
                        >
                          <div className="min-w-0">
                            <Link
                              to={`/products/${prod._id}`}
                              onClick={onClose}
                              className="text-xs font-semibold text-zinc-900 hover:text-emerald-900 block truncate"
                            >
                              {prod.name}
                            </Link>
                            <p className="text-[11px] text-zinc-500">
                              {prod.storeName} · {prod.unit} ·{' '}
                              <span className="font-mono font-medium text-zinc-800">
                                {formatCurrency(getEffectiveUnitPrice(prod))}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={prod.stock <= 0}
                            onClick={() => addToCart(prod, 1)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-900 text-white text-[11px] font-medium hover:bg-emerald-800 disabled:bg-zinc-200 disabled:text-zinc-500 shrink-0 cursor-pointer"
                          >
                            <ShoppingBag className="h-3 w-3" />
                            <span>{prod.stock > 0 ? 'Add' : 'Out'}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-zinc-500 bg-white border border-zinc-200 rounded-xl px-4 py-3 w-fit">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-800" />
                  <span>Checking live store catalog...</span>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {messages.length <= 1 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-medium text-zinc-500">Try asking:</p>
                  <div className="flex flex-col gap-2">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendMessage(q)}
                        className="text-left text-xs text-zinc-700 bg-white border border-zinc-200 hover:border-emerald-700 rounded-lg px-3 py-2 transition-colors cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} className="p-4 bg-white border-t border-zinc-200">
              <div className="flex items-center gap-2">
                <label htmlFor="ai-grocery-input" className="sr-only">
                  Ask GreenBasket AI
                </label>
                <input
                  id="ai-grocery-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about meals, units, or alternatives..."
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-800"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message to AI assistant"
                  className="h-10 w-10 rounded-lg bg-emerald-900 text-white flex items-center justify-center hover:bg-emerald-800 disabled:bg-zinc-200 disabled:text-zinc-400 transition-colors shrink-0 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
