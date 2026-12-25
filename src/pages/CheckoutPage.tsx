/**
 * Checkout Page
 *
 * Collects delivery details and lets customers choose between Cash on Delivery
 * and Stripe. Subtotals, coupons, and delivery charges are previewed here and
 * strictly recalculated on the server when `POST /api/orders` runs.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, Lock, Tag, Truck, CreditCard, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { apiFetch } from '../lib/api.ts';
import { calculateOrderTotals, formatCurrency } from '../lib/pricing.ts';
import type { CartItem, CouponRecord, PaymentMethod } from '../types/index.ts';
import { PageActionBar } from '../components/PageActionBar.tsx';

const BUY_NOW_STORAGE_KEY = 'gb_buy_now_item';

function readStoredBuyNowItem(): CartItem | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(BUY_NOW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CartItem>;
    if (!parsed || typeof parsed.productId !== 'string' || typeof parsed.quantity !== 'number') {
      return null;
    }
    return parsed as CartItem;
  } catch {
    return null;
  }
}

interface PaymentConfig {
  imgbbConfigured: boolean;
  stripeConfigured: boolean;
}

export function CheckoutPage() {
  const { user } = useAuth();
  const { items: cartItems, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const isBuyNow = searchParams.get('mode') === 'buynow';
  const stateBuyNow = (location.state as { buyNowItem?: CartItem } | null)?.buyNowItem ?? null;
  const buyNowItem = useMemo(
    () => (isBuyNow ? stateBuyNow || readStoredBuyNowItem() : null),
    [isBuyNow, stateBuyNow]
  );
  const items = useMemo(
    () => (isBuyNow ? (buyNowItem ? [buyNowItem] : []) : cartItems),
    [isBuyNow, buyNowItem, cartItems]
  );

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [contactNumber, setContactNumber] = useState(user?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [gatewayConfig, setGatewayConfig] = useState<PaymentConfig | null>(null);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const totals = calculateOrderTotals({ items, coupon: appliedCoupon });

  useEffect(() => {
    let active = true;
    void apiFetch<PaymentConfig>('/api/payments/config')
      .then((cfg) => {
        if (!active) return;
        setGatewayConfig(cfg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isSelectedGatewayMissing =
    gatewayConfig !== null &&
    paymentMethod === 'Stripe' &&
    !gatewayConfig.stripeConfigured;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      setApplyingCoupon(true);
      const res = await apiFetch<{ coupon: CouponRecord }>('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput.trim(), subtotal: totals.subtotal }),
      });
      setAppliedCoupon(res.coupon);
      showToast(`Coupon ${res.coupon.code} applied (${res.coupon.discountPercent}% off).`, 'success');
    } catch (err) {
      setAppliedCoupon(null);
      showToast((err as Error).message || 'Invalid coupon code.', 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      showToast('Your cart is empty.', 'error');
      return;
    }
    if (!customerName.trim() || !contactNumber.trim() || !deliveryAddress.trim()) {
      showToast('Please fill in your name, contact number, and delivery address.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiFetch<{
        redirectPath?: string;
        gatewayUrl?: string;
      }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          deliveryInfo: { customerName, contactNumber, deliveryAddress, notes },
          paymentMethod,
          couponCode: appliedCoupon?.code,
          source: isBuyNow ? 'buynow' : 'cart',
        }),
      });

      if (res.gatewayUrl) {
        if (isBuyNow) {
          try {
            window.sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
          } catch {
            // Ignore storage errors
          }
        }
        showToast(`Redirecting to ${paymentMethod} secure checkout...`, 'info');
        window.location.assign(res.gatewayUrl);
        return;
      }

      if (paymentMethod === 'COD') {
        if (isBuyNow) {
          try {
            window.sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
          } catch {
            // Ignore storage errors
          }
        } else {
          clearCart();
        }
      }
      navigate(res.redirectPath || '/payment/success');
    } catch (err) {
      showToast((err as Error).message || 'Could not initiate order or payment.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-zinc-900">No items to check out</h1>
        <p className="text-sm text-zinc-600">Add groceries to your cart before proceeding to checkout.</p>
        <Link
          to="/shop"
          className="inline-flex items-center px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-semibold"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <PageActionBar
        backLabel={isBuyNow && buyNowItem ? 'Back to Product' : 'Back to Cart'}
        backTo={isBuyNow && buyNowItem ? `/products/${buyNowItem.productId}` : '/cart'}
      />
      <div className="border-b border-zinc-200 pb-5 sm:pb-6">
        <p className="text-xs font-medium text-emerald-800 mb-1.5">
          {isBuyNow ? 'Direct Buy Now Checkout' : 'Secure Checkout'}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">
          Delivery & Payment Details
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Delivery Information */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100">
              <Truck className="h-4 w-4 text-emerald-900" aria-hidden="true" />
              <h2 className="text-base font-semibold text-zinc-900">1. Delivery Address Form</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="checkout-name" className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Customer Name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-800"
                />
              </div>
              <div>
                <label htmlFor="checkout-phone" className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Contact Number
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-800"
                />
              </div>
            </div>

            <div>
              <label htmlFor="checkout-address" className="block text-xs font-medium text-zinc-700 mb-1.5">
                Delivery Address
              </label>
              <textarea
                id="checkout-address"
                rows={3}
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Street address, apartment/suite, neighborhood"
                className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label htmlFor="checkout-notes" className="block text-xs font-medium text-zinc-700 mb-1.5">
                Delivery Instructions (Optional)
              </label>
              <input
                id="checkout-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ring bell or leave with concierge"
                className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>
          </section>

          {/* Payment Method */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100">
              <CreditCard className="h-4 w-4 text-emerald-900" aria-hidden="true" />
              <h2 className="text-base font-semibold text-zinc-900">2. Payment Method</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['COD', 'Stripe'] as PaymentMethod[]).map((method) => {
                const isConfigured =
                  method === 'COD' ? true : gatewayConfig?.stripeConfigured ?? true;

                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      paymentMethod === method
                        ? 'border-emerald-800 bg-emerald-50/60 text-emerald-950'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                    }`}
                  >
                    <p className="text-sm font-semibold">
                      {method === 'COD' ? 'Cash on Delivery' : 'Stripe'}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {method === 'COD'
                        ? 'Pay on doorstep arrival'
                        : isConfigured
                        ? 'Instant online payment'
                        : 'Awaiting server secret'}
                    </p>
                  </button>
                );
              })}
            </div>

            {isSelectedGatewayMissing && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Stripe credentials are not configured on the server yet.
                  </p>
                  <p className="mt-0.5 text-amber-800">
                    Add STRIPE_SECRET_KEY in your server environment secrets to enable live card checkout, or select Cash on Delivery.
                  </p>
                </div>
              </div>
            )}

            {paymentMethod !== 'COD' && !isSelectedGatewayMissing && (
              <p className="text-xs text-zinc-500 rounded-lg bg-[#FAF9F6] border border-zinc-200 p-3.5">
                Totals are verified on the server before launching your encrypted {paymentMethod} checkout session. Your cart clears automatically once payment is confirmed.
              </p>
            )}
          </section>
        </div>

        {/* Summary & Coupon */}
        <aside className="lg:col-span-5 rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-5">
          <h2 className="font-display text-xl font-semibold text-zinc-900">Order Review</h2>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1 border-b border-zinc-100 pb-4">
            {items.map((item) => (
              <div key={item.productId} className="flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-zinc-900 truncate">{item.name}</p>
                  <p className="text-xs text-zinc-500">
                    {item.quantity} × {formatCurrency(item.unitPrice)} · {item.storeName}
                  </p>
                </div>
                <span className="font-mono font-medium text-zinc-900 tabular-nums shrink-0">
                  {formatCurrency(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon Input */}
          <div className="space-y-2">
            <label htmlFor="coupon-code" className="flex items-center gap-1.5 text-xs font-medium text-zinc-700">
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Promo Coupon (Try GREEN10 or HARVEST15)</span>
            </label>
            <div className="flex gap-2">
              <input
                id="coupon-code"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter code"
                className="flex-1 min-w-0 rounded-lg border border-zinc-300 px-3 py-2 text-sm uppercase"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={applyingCoupon || !couponInput.trim()}
                className="px-4 py-2 rounded-lg border border-zinc-300 bg-zinc-50 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 shrink-0 cursor-pointer"
              >
                {applyingCoupon ? 'Checking...' : 'Apply'}
              </button>
            </div>
          </div>

          <div className="space-y-2 text-sm border-t border-zinc-100 pt-4">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatCurrency(totals.subtotal)}</span>
            </div>
            {totals.couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-800">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span className="font-mono tabular-nums">−{formatCurrency(totals.couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600">
              <span>Delivery Charge</span>
              <span className="font-mono tabular-nums">
                {totals.deliveryCharge === 0 ? 'Free' : formatCurrency(totals.deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-3 border-t border-zinc-100">
              <span className="font-semibold text-zinc-900">Final Payable</span>
              <span className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                {formatCurrency(totals.finalPayable)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {submitting
                ? paymentMethod === 'COD'
                  ? 'Placing Order...'
                  : `Connecting to ${paymentMethod}...`
                : paymentMethod === 'COD'
                ? 'Confirm Cash on Delivery Order'
                : `Pay ${formatCurrency(totals.finalPayable)} via ${paymentMethod}`}
            </span>
          </button>
        </aside>
      </form>
    </div>
  );
}
