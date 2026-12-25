/**
 * Product Details Page
 *
 * Shows full product information, live stock status, store card, add-to-cart and
 * wishlist controls, customer reviews (with submission form), and related items.
 */

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ShoppingBag,
  Heart,
  Minus,
  Plus,
  Store as StoreIcon,
  Star,
  Loader2,
  MapPin,
  Clock,
  ThermometerSnowflake,
  CheckCircle2,
  Check,
  Maximize2,
  X,
  ArrowRight,
  Lock,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ProductRecord, ReviewRecord, StoreRecord } from '../types/index.ts';
import { apiFetch, peekApiCache } from '../lib/api.ts';
import {
  formatCurrency,
  getDiscountPercent,
  getEffectiveUnitPrice,
  getStockLabel,
} from '../lib/pricing.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { PageActionBar } from '../components/PageActionBar.tsx';

interface ProductDetailResponse {
  product: ProductRecord;
  store: StoreRecord | null;
  reviews: ReviewRecord[];
  avgRating: number;
  relatedProducts?: ProductRecord[];
}

export function ProductDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, redirectToLogin } = useAuth();
  const { addToCart, isInCart, wishlistIds, toggleWishlist } = useCart();
  const { showToast } = useToast();

  const initialCache = id ? peekApiCache<ProductDetailResponse>(`/api/products/${id}`) : null;
  const [data, setData] = useState<ProductDetailResponse | null>(initialCache);
  const [loading, setLoading] = useState(!initialCache);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchDetail = async (silent = false) => {
    if (!id) return;
    try {
      if (!silent) {
        const cached = peekApiCache<ProductDetailResponse>(`/api/products/${id}`);
        if (cached) {
          setData(cached);
          setLoading(false);
        } else {
          setLoading(true);
        }
      }
      setErrorMsg(null);
      const res = await apiFetch<ProductDetailResponse>(`/api/products/${id}`);
      setData(res);
      setQty(1);
    } catch (err) {
      if (!silent) {
        setErrorMsg((err as Error).message || 'Product not found.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    void fetchDetail(false);
  }, [id]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  const handleAdd = (product: ProductRecord) => {
    addToCart(product, qty);
  };

  const handleBuyNow = (product: ProductRecord) => {
    if (!user) {
      redirectToLogin();
      return;
    }
    if (product.stock <= 0) {
      showToast(`${product.name} is currently out of stock.`, 'error');
      return;
    }
    const clampedQty = Math.max(1, Math.min(product.stock, qty));
    const buyNowItem = {
      productId: product._id,
      name: product.name,
      imageUrl: product.imageUrl,
      storeId: product.storeId,
      storeName: product.storeName,
      unit: product.unit,
      unitPrice: getEffectiveUnitPrice(product),
      regularPrice: product.regularPrice,
      quantity: clampedQty,
      stock: product.stock,
    };
    try {
      window.sessionStorage.setItem('gb_buy_now_item', JSON.stringify(buyNowItem));
    } catch {
      // Ignore storage access errors; route state still carries the item
    }
    navigate('/checkout?mode=buynow', { state: { buyNowItem } });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      redirectToLogin();
      return;
    }
    if (!id || !comment.trim()) return;
    try {
      setSubmittingReview(true);
      await apiFetch(`/api/products/${id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      setComment('');
      showToast('Thank you! Your product review has been posted.', 'success');
      await fetchDetail();
    } catch (err) {
      showToast((err as Error).message || 'Could not submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 pb-20 sm:pt-4 sm:pb-12">
        <div className="h-8 w-28 bg-zinc-200 rounded-lg mb-3 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 lg:gap-7 animate-pulse">
          <div className="md:col-span-5 lg:col-span-6 space-y-3.5">
            <div className="aspect-[4/3] max-h-[280px] lg:max-h-[420px] rounded-2xl bg-zinc-200" />
            <div className="h-28 rounded-2xl bg-zinc-100" />
          </div>
          <div className="md:col-span-7 lg:col-span-6 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="h-4 w-40 bg-zinc-200 rounded" />
            <div className="h-9 w-3/4 bg-zinc-200 rounded" />
            <div className="h-10 w-48 bg-zinc-200 rounded" />
            <div className="h-16 w-full bg-zinc-100 rounded" />
            <div className="h-12 w-full bg-zinc-200 rounded" />
            <div className="h-24 w-full bg-zinc-100 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-zinc-900">Product Unavailable</h1>
        <p className="text-sm text-zinc-600">{errorMsg || 'We could not find this product.'}</p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-semibold"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const { product, store, reviews, avgRating, relatedProducts = [] } = data;
  const effectivePrice = getEffectiveUnitPrice(product);
  const discountPct = getDiscountPercent(product.regularPrice, product.discountedPrice);
  const stockLabel = getStockLabel(product.stock);
  const isSaved = Boolean(user && wishlistIds.includes(product._id));
  const inCart = Boolean(user && isInCart(product._id));

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 pb-24 sm:pt-4 sm:pb-12">
      <PageActionBar
        backLabel="Back to Shop"
        backTo="/shop"
        showCart={false}
        className="mb-3"
      />

      {/* Main Responsive Product Showcase */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 md:gap-6 lg:gap-7 items-stretch mb-8 sm:mb-10">
        {/* Left: Crisp Responsive Image Showcase (top on mobile, left col on tablet/desktop) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="order-1 md:col-span-5 lg:col-span-6 flex flex-col gap-3.5"
        >
          <div className="group relative rounded-2xl border border-zinc-200/90 bg-[#F4F1EA] overflow-hidden shadow-sm md:flex-1 flex flex-col">
            <div className="aspect-[4/3] md:aspect-auto md:flex-1 min-h-[220px] max-h-[260px] sm:max-h-[340px] md:max-h-[420px] lg:max-h-none w-full overflow-hidden">
              <img
                src={product.imageUrl}
                alt={product.name}
                referrerPolicy="no-referrer"
                onClick={() => setLightboxOpen(true)}
                className="h-full w-full object-cover cursor-zoom-in transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </div>

            {discountPct > 0 && (
              <span className="absolute top-3 left-3 bg-emerald-900 text-white text-xs font-semibold px-2.5 py-1 rounded-lg tabular-nums shadow-sm pointer-events-none">
                Save {discountPct}%
              </span>
            )}

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Expand product photo"
              title="View full photo"
              className="absolute bottom-3 right-3 inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-white/95 hover:bg-white text-zinc-800 border border-zinc-200/80 shadow-sm backdrop-blur-sm transition-all cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-zinc-950/15 to-transparent" />
          </div>

          {/* Desktop/Tablet Provenance & Storage Details under photo */}
          <div className="hidden md:block shrink-0 rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs space-y-3">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <div className="flex items-start gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-900 shrink-0">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                    Farm / Origin
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-zinc-900 mt-0.5 leading-snug">
                    {product.origin || `${product.storeName} Local Harvest`}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-900 shrink-0">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                    Freshness Window
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-zinc-900 mt-0.5 leading-snug">
                    {product.shelfLife || 'Harvested & packed fresh daily'}
                  </p>
                </div>
              </div>
            </div>

            {product.storageTip && (
              <div className="flex items-start gap-2.5 pt-3 border-t border-zinc-100">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-emerald-900 shrink-0">
                  <ThermometerSnowflake className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 text-xs leading-relaxed text-zinc-700">
                  <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-0.5">
                    Storage Guidance
                  </p>
                  <p>{product.storageTip}</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Right: Tight, Above-the-Fold Purchase & Store Card (2nd on mobile!) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="order-2 md:col-span-7 lg:col-span-6 rounded-2xl border border-zinc-200/90 bg-white p-4 sm:p-5 lg:p-6 flex flex-col justify-between gap-4 shadow-sm"
        >
          {/* Meta + Title + Rating */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-emerald-800">
                {product.category} · {product.unit}
              </p>
              {product.sku && (
                <span className="font-mono text-[11px] text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-md">
                  SKU: {product.sku}
                </span>
              )}
            </div>

            <h1 className="font-display text-xl sm:text-2xl lg:text-[28px] font-semibold text-zinc-900 leading-tight">
              {product.name}
            </h1>

            {reviews.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs sm:text-sm text-zinc-600">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" aria-hidden="true" />
                <span className="font-semibold text-zinc-900 tabular-nums">{avgRating}</span>
                <span>
                  ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            )}
          </div>

          {/* Price + Inline Stock Status */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pb-3.5 border-b border-zinc-100">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-mono text-2xl sm:text-[28px] font-semibold text-zinc-900 tabular-nums">
                {formatCurrency(effectivePrice)}
              </span>
              {discountPct > 0 && (
                <>
                  <span className="font-mono text-sm text-zinc-400 line-through tabular-nums">
                    {formatCurrency(product.regularPrice)}
                  </span>
                  <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-md">
                    Save {discountPct}%
                  </span>
                </>
              )}
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${
                product.stock <= 0
                  ? 'text-red-700'
                  : product.stock <= 8
                  ? 'text-amber-700'
                  : 'text-emerald-800'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  product.stock <= 0
                    ? 'bg-red-500'
                    : product.stock <= 8
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                aria-hidden="true"
              />
              {product.stock > 0 ? `${stockLabel} · ${product.stock} left` : stockLabel}
            </span>
          </div>

          <p className="text-sm text-zinc-600 leading-relaxed">{product.description}</p>

          {/* Primary Purchase Controls (positioned high for fast mobile/tablet checkout) */}
          <div className="rounded-xl bg-[#FAF9F6] border border-zinc-200/70 p-3 sm:p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center rounded-xl border border-zinc-300 bg-white h-10 shrink-0">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={inCart}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="h-full w-9 flex items-center justify-center text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer disabled:cursor-default rounded-l-xl"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={inCart}
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="h-full w-9 flex items-center justify-center text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer disabled:cursor-default rounded-r-xl"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="text-right">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
                    Total
                  </p>
                  <p className="font-mono text-sm font-semibold text-zinc-900 tabular-nums leading-tight">
                    {formatCurrency(effectivePrice * qty)}
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => void toggleWishlist(product._id)}
                  aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                    isSaved
                      ? 'border-red-200 bg-red-50 text-red-600'
                      : 'border-zinc-300 bg-white text-zinc-700 hover:text-red-600 hover:border-red-200'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isSaved ? 'fill-red-600 text-red-600' : ''}`} />
                </motion.button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <motion.button
                type="button"
                whileTap={inCart ? undefined : { scale: 0.98 }}
                disabled={product.stock <= 0 || inCart}
                onClick={() => handleAdd(product)}
                className={`h-10 sm:h-11 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  inCart
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 cursor-default'
                    : product.stock <= 0
                    ? 'bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed'
                    : 'bg-white text-emerald-900 border-2 border-emerald-900 hover:bg-emerald-50 cursor-pointer'
                }`}
              >
                {inCart ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>In Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}</span>
                  </>
                )}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                disabled={product.stock <= 0}
                onClick={() => handleBuyNow(product)}
                className={`h-10 sm:h-11 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shadow-xs ${
                  product.stock <= 0
                    ? 'bg-zinc-200 text-zinc-500 cursor-not-allowed'
                    : 'bg-emerald-900 text-white hover:bg-emerald-800 cursor-pointer'
                }`}
              >
                <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Buy Now</span>
              </motion.button>
            </div>
          </div>

          {/* Compact Nutrition & Quality Checklist */}
          {product.nutritionHighlights && product.nutritionHighlights.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                Quality &amp; Nutrition Highlights
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {product.nutritionHighlights.map((item, idx) => {
                  const isOddLast =
                    product.nutritionHighlights!.length % 2 === 1 &&
                    idx === product.nutritionHighlights!.length - 1;
                  return (
                    <li
                      key={item}
                      className={`flex items-center gap-2 rounded-lg bg-[#FAF9F6] border border-zinc-100 px-2.5 py-2 text-xs text-zinc-700 ${
                        isOddLast ? 'sm:col-span-2' : ''
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                      <span className="leading-snug">{item}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Store Card */}
          {store && (
            <Link
              to={`/shop?storeId=${store._id}`}
              className="group flex items-center justify-between gap-3 rounded-xl border border-zinc-200/90 bg-[#FAF9F6] hover:border-emerald-300 p-3 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {store.coverPhotoUrl || store.logoUrl ? (
                  <img
                    src={store.logoUrl || store.coverPhotoUrl}
                    alt={store.name}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-lg object-cover border border-zinc-200 shrink-0"
                  />
                ) : (
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-900 shrink-0">
                    <StoreIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 group-hover:text-emerald-900 truncate leading-snug">
                    {store.name}
                  </p>
                  <p className="text-xs text-zinc-500 truncate leading-snug">
                    {store.neighborhood} · {store.deliveryEta} · ★ {store.rating.toFixed(1)}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-900 whitespace-nowrap shrink-0">
                <span>Visit Store</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          )}
        </motion.div>

        {/* Mobile Provenance & Storage Details (after purchase card) */}
        <div className="order-3 md:hidden rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-start gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-900 shrink-0">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                  Farm / Origin
                </p>
                <p className="text-xs sm:text-sm font-semibold text-zinc-900 mt-0.5 leading-snug">
                  {product.origin || `${product.storeName} Local Harvest`}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-900 shrink-0">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                  Freshness Window
                </p>
                <p className="text-xs sm:text-sm font-semibold text-zinc-900 mt-0.5 leading-snug">
                  {product.shelfLife || 'Harvested & packed fresh daily'}
                </p>
              </div>
            </div>
          </div>

          {product.storageTip && (
            <div className="flex items-start gap-2.5 pt-3 border-t border-zinc-100">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-emerald-900 shrink-0">
                <ThermometerSnowflake className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 text-xs leading-relaxed text-zinc-700">
                <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-0.5">
                  Storage Guidance
                </p>
                <p>{product.storageTip}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-8 space-y-6 mb-8 sm:mb-10">
        <h2 className="font-display text-xl font-semibold text-zinc-900">
          Verified Buyer Reviews ({reviews.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-8">
          <div className="md:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-zinc-500">
                No reviews yet. Customers who purchase this item can share their feedback here.
              </p>
            ) : (
              reviews.map((rev) => (
                <div key={rev._id} className="border-b border-zinc-100 pb-4 last:border-b-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold text-zinc-900">{rev.userName}</span>
                    <span className="text-xs text-zinc-500 tabular-nums">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mb-1.5">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    ))}
                  </div>
                  <p className="text-sm text-zinc-600">{rev.comment}</p>
                </div>
              ))
            )}
          </div>

          <div className="md:col-span-5 bg-[#FAF9F6] p-4 sm:p-5 rounded-xl border border-zinc-200">
            {user ? (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <h3 className="text-sm font-semibold text-zinc-900">Write a Product Review</h3>
                <p className="text-xs text-zinc-500">
                  Available for customers who have ordered this item.
                </p>
                <div>
                  <label htmlFor="review-rating" className="block text-xs font-medium text-zinc-700 mb-1">
                    Rating
                  </label>
                  <select
                    id="review-rating"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value={5}>5 Stars — Excellent</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Poor</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="review-comment" className="block text-xs font-medium text-zinc-700 mb-1">
                    Your Review
                  </label>
                  <textarea
                    id="review-comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="How was the freshness and packaging?"
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                >
                  {submittingReview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Submit Review</span>
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-900">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="text-sm font-semibold text-zinc-900">Purchased this item?</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Sign in with your account to share freshness ratings and review this grocery item.
                </p>
                <button
                  type="button"
                  onClick={() => redirectToLogin()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                >
                  <span>Sign In to Review</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-emerald-800 mb-1">More Fresh Picks</p>
              <h2 className="font-display text-2xl font-semibold text-zinc-900">
                Related Grocery Essentials
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-sm font-semibold text-emerald-900 hover:text-emerald-700"
            >
              View All Groceries
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel._id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Product Photo Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${product.name} full photo`}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/88 backdrop-blur-sm p-4 sm:p-8"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close photo preview"
              className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <motion.img
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              src={product.imageUrl}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
