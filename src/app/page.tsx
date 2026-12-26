import React, { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { FullScreenLoader } from '../components/LoadingSkeletons.tsx';
import { HomePage } from '../pages/HomePage.tsx';
import { lazyWithRetry, reloadOnceForChunkError } from '../lib/lazyRetry.ts';
import RootLayout from './layout.tsx';
import './globals.css';

const ShopPage = lazyWithRetry(() =>
  import('../pages/ShopPage.tsx').then((m) => ({ default: m.ShopPage }))
);
const ProductDetailsPage = lazyWithRetry(() =>
  import('../pages/ProductDetailsPage.tsx').then((m) => ({ default: m.ProductDetailsPage }))
);
const LoginPage = lazyWithRetry(() =>
  import('../pages/LoginPage.tsx').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazyWithRetry(() =>
  import('../pages/RegisterPage.tsx').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazyWithRetry(() =>
  import('../pages/ForgotPasswordPage.tsx').then((m) => ({ default: m.ForgotPasswordPage }))
);
const CartPage = lazyWithRetry(() =>
  import('../pages/CartPage.tsx').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazyWithRetry(() =>
  import('../pages/CheckoutPage.tsx').then((m) => ({ default: m.CheckoutPage }))
);
const PaymentResultPage = lazyWithRetry(() =>
  import('../pages/PaymentResultPage.tsx').then((m) => ({ default: m.PaymentResultPage }))
);
const WishlistPage = lazyWithRetry(() =>
  import('../pages/WishlistPage.tsx').then((m) => ({ default: m.WishlistPage }))
);
const DashboardPage = lazyWithRetry(() =>
  import('../pages/DashboardPage.tsx').then((m) => ({ default: m.DashboardPage }))
);
const NotFoundPage = lazyWithRetry(() =>
  import('../pages/NotFoundPage.tsx').then((m) => ({ default: m.NotFoundPage }))
);

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    reloadOnceForChunkError();
  });
}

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

if (typeof document !== 'undefined') {
  const rootElement = document.getElementById('root');
  if (rootElement) {
    createRoot(rootElement).render(<AppPage />);
  }
}
