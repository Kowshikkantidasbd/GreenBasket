import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, ShoppingBag, Lock, X, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface AuthPromptState {
  open: boolean;
  kind: 'wishlist' | 'cart' | 'review' | 'general';
  title: string;
  description: string;
}

interface AuthPromptModalProps {
  prompt: AuthPromptState | null;
  onClose: () => void;
}

export function AuthPromptModal({ prompt, onClose }: AuthPromptModalProps) {
  const location = useLocation();
  const returnPath = location.pathname + location.search;

  useEffect(() => {
    if (!prompt?.open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prompt?.open, onClose]);

  const iconNode =
    prompt?.kind === 'wishlist' ? (
      <Heart className="h-5 w-5 text-red-600" aria-hidden="true" />
    ) : prompt?.kind === 'cart' ? (
      <ShoppingBag className="h-5 w-5 text-emerald-900" aria-hidden="true" />
    ) : (
      <Lock className="h-5 w-5 text-emerald-900" aria-hidden="true" />
    );

  const iconBg =
    prompt?.kind === 'wishlist' ? 'bg-red-50 border-red-100' : 'bg-emerald-50 border-emerald-100';

  return (
    <AnimatePresence>
      {prompt?.open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-prompt-title"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-sm px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-5"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign-in prompt"
              className="absolute top-3.5 right-3.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="space-y-3 pr-6">
              <span
                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${iconBg}`}
              >
                {iconNode}
              </span>
              <div>
                <h2
                  id="auth-prompt-title"
                  className="font-display text-xl font-semibold text-zinc-900 leading-snug"
                >
                  {prompt.title}
                </h2>
                <p className="text-sm text-zinc-600 mt-1.5 leading-relaxed">
                  {prompt.description}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <Link
                to="/login"
                state={{ from: returnPath }}
                onClick={onClose}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
              >
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/register"
                state={{ from: returnPath }}
                onClick={onClose}
                className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-zinc-300 bg-white text-sm font-semibold text-zinc-800 hover:bg-zinc-50 transition-colors"
              >
                Register
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
