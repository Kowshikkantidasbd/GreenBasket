/**
 * Root Application Layout
 *
 * Wraps every page with global providers (error boundary, motion preferences,
 * router, toast notifications, authentication, and cart state) plus the shared
 * Navbar, Footer, and the floating GreenBasket AI Grocery Assistant.
 *
 * Note: This project runs on React + Vite in AI Studio, structured under
 * `frontend/src/app/` (`globals.css`, `layout.tsx`, `page.tsx`) to stay clean
 * and easy to migrate to Next.js App Router locally if needed.
 */

import React, { useEffect, useState } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { AuthProvider } from '../context/AuthContext.tsx';
import { CartProvider } from '../context/CartContext.tsx';
import { ToastProvider } from '../context/ToastContext.tsx';
import { ErrorBoundary } from '../components/ErrorBoundary.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { Footer } from '../components/Footer.tsx';
import { AiAssistantDrawer } from '../components/AiAssistantDrawer.tsx';

function LayoutChrome({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const [aiOpen, setAiOpen] = useState(false);

  useEffect(() => {
    const handleOpenAi = () => setAiOpen(true);
    window.addEventListener('gb:open-ai', handleOpenAi);
    return () => window.removeEventListener('gb:open-ai', handleOpenAi);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-zinc-900">
      {!isAuthPage && <Navbar />}
      <main className="flex-1">{children}</main>
      {!isAuthPage && <Footer />}

      {!isAuthPage && !aiOpen && (
        <button
          type="button"
          onClick={() => setAiOpen(true)}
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

      {!isAuthPage && <AiAssistantDrawer open={aiOpen} onClose={() => setAiOpen(false)} />}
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
