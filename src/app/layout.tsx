/**
 * Root Application Layout
 *
 * Wraps every page with global providers (error boundary, motion preferences,
 * router, toast notifications, authentication, and cart state) plus the shared
 * Navbar, Footer, and sign-in prompt modal.
 *
 * Note: This project runs on React + Vite in AI Studio, structured under
 * `frontend/src/app/` (`globals.css`, `layout.tsx`, `page.tsx`) to stay clean
 * and easy to migrate to Next.js App Router locally if needed.
 */

import React from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from '../context/AuthContext.tsx';
import { CartProvider } from '../context/CartContext.tsx';
import { ToastProvider } from '../context/ToastContext.tsx';
import { ErrorBoundary } from '../components/ErrorBoundary.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { Footer } from '../components/Footer.tsx';
import { AuthPromptModal } from '../components/AuthPromptModal.tsx';

function LayoutChrome({ children }: { children: React.ReactNode }) {
  const { authPrompt, closeAuthPrompt } = useAuth();
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-zinc-900">
      {!isAuthPage && <Navbar />}
      <main className="flex-1">{children}</main>
      {!isAuthPage && <Footer />}
      <AuthPromptModal prompt={authPrompt} onClose={closeAuthPrompt} />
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
