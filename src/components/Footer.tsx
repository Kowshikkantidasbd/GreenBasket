import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Leaf,
  Truck,
  ShieldCheck,
  Clock,
  Mail,
  ArrowRight,
  Copy,
  Check,
  MapPin,
  CreditCard,
  Loader2,
  Tag,
} from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import { useToast } from '../context/ToastContext.tsx';

const MARKETPLACE_LINKS = [
  { label: 'Browse All Groceries', to: '/shop' },
  { label: 'Weekly Offers & Deals', to: '/shop?discountedOnly=true' },
  { label: 'Fresh Produce', to: '/shop?category=Fresh+Produce' },
  { label: 'Dairy & Farm Eggs', to: '/shop?category=Dairy+%26+Eggs' },
  { label: 'Snacks & Beverages', to: '/shop?category=Snacks+%26+Nuts' },
  { label: 'Shopping Cart', to: '/cart' },
];

const PARTNER_STORES = [
  { name: 'Meadowbrook Farm', eta: '30–45 min', id: 'store_meadowbrook' },
  { name: 'Valley Creamery & Bakery', eta: '35–50 min', id: 'store_valley' },
  { name: 'Harbor Pantry & Organics', eta: '40–55 min', id: 'store_harbor' },
  { name: 'Cedar Grove Roasters', eta: '25–40 min', id: 'store_cedar' },
];

export function Footer() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyCoupon = async () => {
    try {
      await navigator.clipboard.writeText('GREEN10');
      setCopiedCode(true);
      showToast('Copied promo code GREEN10 (10% off $20+)', 'success');
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast('Could not copy code.', 'error');
    }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ ok: boolean; message: string; alreadySubscribed?: boolean }>(
        '/api/newsletter',
        {
          method: 'POST',
          body: JSON.stringify({ email: trimmed }),
        }
      );
      setSubscribed(true);
      setEmail('');
      showToast(res.message, res.alreadySubscribed ? 'info' : 'success');
    } catch (err) {
      showToast((err as Error).message || 'Unable to subscribe right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="cv-auto relative overflow-hidden bg-gradient-to-b from-[#07261b] via-[#041811] to-[#020c08] text-emerald-50/90 border-t border-emerald-900/60 mt-10 sm:mt-20">
      {/* Subtle botanical ambient glow (desktop only to keep mobile scroll crisp) */}
      <div
        aria-hidden="true"
        className="hidden sm:block pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="hidden sm:block pointer-events-none absolute bottom-0 -left-24 h-72 w-72 rounded-full bg-emerald-400/5 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Harvest Club Newsletter + First-Order Promo Banner */}
        <div className="py-9 sm:py-11 border-b border-emerald-800/40 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-lg space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-emerald-300">
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fresh Harvest Drops</span>
            </div>
            <h2 className="font-display text-2xl sm:text-[26px] font-semibold text-white tracking-tight leading-snug">
              Seasonal picks & weekly savings, straight to your inbox.
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100/70">
              Get early access to morning harvests and save 10% on orders $20+ with{' '}
              <button
                type="button"
                onClick={() => void handleCopyCoupon()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-900/80 border border-emerald-600/50 font-mono text-xs font-semibold text-emerald-200 hover:bg-emerald-800 transition-colors cursor-pointer"
              >
                <span>GREEN10</span>
                {copiedCode ? (
                  <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3 text-emerald-300/80" aria-hidden="true" />
                )}
              </button>
            </p>
          </div>

          <form
            onSubmit={handleSubscribe}
            className="w-full max-w-md flex flex-col sm:flex-row gap-2.5 shrink-0"
          >
            <label htmlFor="footer-newsletter-email" className="sr-only">
              Email address for weekly harvest deals
            </label>
            <div className="relative flex-1">
              <Mail
                className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-300/60"
                aria-hidden="true"
              />
              <input
                id="footer-newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={subscribed ? 'Thanks for joining!' : 'you@example.com'}
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#0a2f22]/90 border border-emerald-700/60 text-sm text-white placeholder:text-emerald-200/45 focus:outline-none focus:border-emerald-400 transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 px-5 rounded-xl bg-emerald-500 text-emerald-950 font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-emerald-400 disabled:opacity-60 transition-colors shrink-0 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <>
                  <span>Subscribe</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Main 4-Column Directory */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-x-8 gap-y-10 py-11 sm:py-14 border-b border-emerald-800/40">
          {/* Column 1: Brand & Trust Promises */}
          <div className="lg:col-span-4 space-y-5">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white group">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600/90 border border-emerald-400/40 text-white shadow-sm group-hover:bg-emerald-500 transition-colors">
                <Leaf className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="font-display text-2xl font-semibold tracking-tight">GreenBasket</span>
            </Link>

            <p className="text-sm text-emerald-100/70 leading-relaxed max-w-sm">
              Connecting neighborhood farms, creameries, roasters, and artisan pantries directly to
              your kitchen with honest pricing and chilled same-day delivery.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div className="flex items-center gap-2 rounded-xl bg-emerald-950/70 border border-emerald-800/60 px-3 py-2 text-xs text-emerald-100/85">
                <Truck className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Free delivery $45+</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-emerald-950/70 border border-emerald-800/60 px-3 py-2 text-xs text-emerald-100/85">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Stripe & Cash on Delivery</span>
              </div>
            </div>
          </div>

          {/* Column 2: Marketplace */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-emerald-300 mb-4">
              Marketplace
            </h3>
            <ul className="space-y-2.5 text-sm text-emerald-100/75">
              {MARKETPLACE_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="hover:text-white transition-colors inline-flex items-center gap-1"
                  >
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Partner Stores */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-emerald-300 mb-4">
              Partner Stores
            </h3>
            <ul className="space-y-2.5 text-sm text-emerald-100/75">
              {PARTNER_STORES.map((store) => (
                <li key={store.id}>
                  <Link
                    to={`/shop?storeId=${store.id}`}
                    className="group flex items-center justify-between gap-2 rounded-lg hover:text-white transition-colors"
                  >
                    <span className="truncate">{store.name}</span>
                    <span className="font-mono text-[10.5px] text-emerald-300/70 group-hover:text-emerald-300 shrink-0">
                      {store.eta}
                    </span>
                  </Link>
                </li>
              ))}
              <li className="pt-1">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1 text-emerald-300 font-medium hover:text-emerald-200 transition-colors"
                >
                  <span>Become a Store Manager</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Customer Care & Social */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-emerald-300 mb-4">
              Customer Care
            </h3>
            <ul className="space-y-3 text-sm text-emerald-100/75">
              <li className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-white font-medium text-xs">Daily Delivery Hours</p>
                  <p className="text-xs text-emerald-100/65">7:00 AM – 10:00 PM (7 days)</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-white font-medium text-xs">Coverage</p>
                  <p className="text-xs text-emerald-100/65">
                    North Valley · Old Mill · Harborfront · Eastside
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <a
                  href="mailto:support@greenbasket.app"
                  className="text-xs text-emerald-200 hover:text-white transition-colors"
                >
                  support@greenbasket.app
                </a>
              </li>
            </ul>

            <div className="flex items-center gap-2.5 pt-2">
              <a
                href="#x-social"
                onClick={(e) => e.preventDefault()}
                aria-label="GreenBasket on X"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-800/80 bg-emerald-950/70 text-emerald-200/80 hover:text-white hover:border-emerald-600 hover:bg-emerald-900 transition-colors"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="#instagram"
                onClick={(e) => e.preventDefault()}
                aria-label="GreenBasket on Instagram"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-800/80 bg-emerald-950/70 text-emerald-200/80 hover:text-white hover:border-emerald-600 hover:bg-emerald-900 transition-colors"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 stroke-current fill-none"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <Link
                to="/wishlist"
                className="inline-flex h-9 px-3 items-center justify-center rounded-xl border border-emerald-800/80 bg-emerald-950/70 text-xs font-medium text-emerald-200/90 hover:text-white hover:border-emerald-600 hover:bg-emerald-900 transition-colors"
              >
                Saved Wishlist
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Payment Bar — right padding avoids floating Ask AI button */}
        <div className="py-6 sm:pr-32 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-200/55 text-center sm:text-left pb-20 sm:pb-6">
          <p>© {new Date().getFullYear()} GreenBasket Marketplace. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-emerald-200/70">
              <CreditCard className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>Stripe Secure Checkout</span>
            </span>
            <span aria-hidden="true" className="text-emerald-800">•</span>
            <span>Cash on Delivery</span>
            <span aria-hidden="true" className="text-emerald-800">•</span>
            <Link to="/shop" className="hover:text-emerald-200 transition-colors">
              Full Catalog
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
