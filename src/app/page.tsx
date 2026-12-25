/**
 * Root Application Page & Route Table
 *
 * Keeps the storefront HomePage eager for instant LCP and code-splits all
 * secondary pages (dashboards, charts, shop, checkout, auth) via React.lazy()
 * so the initial bundle stays small and fast on mobile and desktop.
 */

import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { FullScreenLoader } from '../components/LoadingSkeletons.tsx';
import { HomePage } from '../pages/HomePage.tsx';
import RootLayout from './layout.tsx';
import './globals.css';

const ShopPage = lazy(() => import('../pages/ShopPage.tsx').then((m) => ({ default: m.ShopPage })));
const ProductDetailsPage = lazy(() =>
  import('../pages/ProductDetailsPage.tsx').then((m) => ({ default: m.ProductDetailsPage }))
);
const LoginPage = lazy(() => import('../pages/LoginPage.tsx').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('../pages/RegisterPage.tsx').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() =>
  import('../pages/ForgotPasswordPage.tsx').then((m) => ({ default: m.ForgotPasswordPage }))
);
const CartPage = lazy(() => import('../pages/CartPage.tsx').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import('../pages/CheckoutPage.tsx').then((m) => ({ default: m.CheckoutPage })));
const PaymentResultPage = lazy(() =>
  import('../pages/PaymentResultPage.tsx').then((m) => ({ default: m.PaymentResultPage }))
);
const WishlistPage = lazy(() => import('../pages/WishlistPage.tsx').then((m) => ({ default: m.WishlistPage })));
const DashboardPage = lazy(() =>
  import('../pages/DashboardPage.tsx').then((m) => ({ default: m.DashboardPage }))
);
const NotFoundPage = lazy(() => import('../pages/NotFoundPage.tsx').then((m) => ({ default: m.NotFoundPage })));

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return <FullScreenLoader label="Restoring your GreenBasket session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  return <>{children}</>;
}

export default function AppPage() {
  return (
    <RootLayout>
      <Suspense fallback={<FullScreenLoader label="Loading page..." />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route
            path="/products/:id"
            element={
              <ProtectedRoute>
                <ProductDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payment/success"
            element={
              <ProtectedRoute>
                <PaymentResultPage mode="success" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payment/fail"
            element={
              <ProtectedRoute>
                <PaymentResultPage mode="fail" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payment/cancel"
            element={
              <ProtectedRoute>
                <PaymentResultPage mode="cancel" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/success"
            element={
              <ProtectedRoute>
                <PaymentResultPage mode="success" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/fail"
            element={
              <ProtectedRoute>
                <PaymentResultPage mode="fail" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cancel"
            element={
              <ProtectedRoute>
                <PaymentResultPage mode="cancel" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/wishlist"
            element={
              <ProtectedRoute>
                <WishlistPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </RootLayout>
  );
}

// Mount the React app in Vite browser builds (no separate main.tsx needed).
if (typeof document !== 'undefined') {
  const rootElement = document.getElementById('root');
  if (rootElement) {
    createRoot(rootElement).render(<AppPage />);
  }
}
