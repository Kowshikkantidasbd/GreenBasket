/**
 * Root Application Page & Route Table
 *
 * Defines all public and protected GreenBasket routes inside `RootLayout`.
 * Public pages render immediately without waiting on session restoration,
 * while private routes (`/checkout`, `/dashboard`, payment callbacks, etc.)
 * are wrapped in `ProtectedRoute` and redirect signed-out visitors to `/login`.
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { FullScreenLoader } from '../components/LoadingSkeletons.tsx';
import { HomePage } from '../pages/HomePage.tsx';
import { ShopPage } from '../pages/ShopPage.tsx';
import { ProductDetailsPage } from '../pages/ProductDetailsPage.tsx';
import { LoginPage } from '../pages/LoginPage.tsx';
import { RegisterPage } from '../pages/RegisterPage.tsx';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage.tsx';
import { CartPage } from '../pages/CartPage.tsx';
import { CheckoutPage } from '../pages/CheckoutPage.tsx';
import { PaymentResultPage } from '../pages/PaymentResultPage.tsx';
import { WishlistPage } from '../pages/WishlistPage.tsx';
import { DashboardPage } from '../pages/DashboardPage.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';
import RootLayout from './layout.tsx';
import './globals.css';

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
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/products/:id" element={<ProductDetailsPage />} />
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
