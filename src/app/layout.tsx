/**
 * Root Application Layout
 *
 * Wraps every page with global providers (error boundary, motion preferences,
 * router, toast notifications, authentication, and cart state) plus the shared
 * Navbar, Footer, and lazy-loaded floating GreenBasket AI Grocery Assistant.
 */

import React, { Suspense, lazy, useEffect, useLayoutEffect, useState } from 'react';
import { BrowserRouter, useLocation, useNavigationType } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { AuthProvider, useAuth } from '../context/AuthContext.tsx';
import { CartProvider } from '../context/CartContext.tsx';
import { ToastProvider, useToast } from '../context/ToastContext.tsx';
import { ErrorBoundary } from '../components/ErrorBoundary.tsx';
import { FullScreenLoader } from '../components/LoadingSkeletons.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { Footer } from '../components/Footer.tsx';

const loadAiDrawer = () =>
  import('../components/AiAssistantDrawer.tsx').then((m) => ({ default: m.AiAssistantDrawer }));

const AiAssistantDrawer = lazy(loadAiDrawer);

function LayoutChrome({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useAuth();
  const { bindNotificationUser } = useToast();
  const location = useLocation();
  const navigationType = useNavigationType();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const [aiOpen, setAiOpen] = useState(false);
  const [hasOpenedAi, setHasOpenedAi] = useState(false);
  const [bootFinished, setBootFinished] = useState(false);

  useLayoutEffect(() => {
    if (navigationType === 'POP' || location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [location.pathname, location.hash, navigationType]);

  useEffect(() => {
    bindNotificationUser(user?._id ?? null);
  }, [user?._id, bindNotificationUser]);

  useEffect(() => {
    if (!authLoading) {
      setBootFinished(true);
      return;
    }
    const timer = window.setTimeout(() => setBootFinished(true), 2200);
    return () => window.clearTimeout(timer);
  }, [authLoading]);

  useEffect(() => {
    const handleOpenAi = () => {
      setHasOpenedAi(true);
      setAiOpen(true);
    };
    window.addEventListener('gb:open-ai', handleOpenAi);
    return () => window.removeEventListener('gb:open-ai', handleOpenAi);
  }, []);

  const handleOpenClick = () => {
    setHasOpenedAi(true);
    setAiOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-zinc-900">
      <AnimatePresence>
        {!bootFinished && (
          <motion.div
            key="initial-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-[70]"
          >
            <FullScreenLoader overlay label="Preparing fresh local stores..." />
          </motion.div>
        )}
      </AnimatePresence>
      {!isAuthPage && <Navbar />}
      <main className="flex-1 w-full">{children}</main>
      {!isAuthPage && <Footer />}

      {!isAuthPage && !aiOpen && (
        <button
          type="button"
          onClick={handleOpenClick}
          onMouseEnter={() => void loadAiDrawer()}
          onFocus={() => void loadAiDrawer()}
          aria-label="Open GreenBasket AI Grocery Assistant"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 h-12 sm:h-12 px-3.5 sm:px-4 rounded-full bg-emerald-950 text-white border border-emerald-800 shadow-lg shadow-emerald-950/25 hover:bg-emerald-900 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
        >
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <Sparkles className="h-4 w-4 text-emerald-200 shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold tracking-tight whitespace-nowrap">Ask AI</span>
        </button>
      )}

      {!isAuthPage && hasOpenedAi && (
        <Suspense fallback={null}>
          <AiAssistantDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <ToastProvider>
            <AuthProvider>
              <CartProvider>
                <LayoutChrome>{children}</LayoutChrome>
              </CartProvider>
            </AuthProvider>
          </ToastProvider>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
}
