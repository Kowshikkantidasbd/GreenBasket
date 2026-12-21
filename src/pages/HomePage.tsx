/**
 * Storefront Home Page
 *
 * Displays the auto-advancing hero banner, featured groceries, active offers,
 * partner stores, benefits, and a quick how-it-works guide. Uses a lightweight
 * in-memory cache so navigating back renders immediately while refreshing.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  BadgePercent,
  Check,
  Sprout,
  Store as StoreIcon,
  MapPin,
  Star,
  Clock,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { ProductRecord, StoreRecord } from '../types/index.ts';
import { apiFetch } from '../lib/api.ts';
import { formatCurrency, getDiscountPercent, getEffectiveUnitPrice } from '../lib/pricing.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductCardSkeleton } from '../components/LoadingSkeletons.tsx';
import { useCart } from '../context/CartContext.tsx';

const HERO_SLIDES = [
  {
    id: 'slide-1',
    kicker: 'Morning Harvest · Direct From Local Growers',
    heading: 'Crisp produce and daily essentials, delivered fresh to your door.',
    description:
      'Shop curated neighborhood stores with transparent farm pricing, real-time stock checks, and same-day doorstep delivery.',
    ctaLabel: 'Shop Now',
    ctaTo: '/shop',
    imageUrl: '/src/assets/images/hero_fresh_harvest_1797496521078.jpg',
    imageAlt: 'Woven market basket filled with fresh kale, heirloom tomatoes, and citrus on a sunlit counter',
  },
  {
    id: 'slide-2',
    kicker: 'Valley Creamery & Hearth Bakery',
    heading: 'Pasture-raised dairy and slow-fermented sourdough every morning.',
    description:
      'Explore glass-bottled milk, farmstead butter, and warm artisan loaves baked before sunrise by local craft makers.',
    ctaLabel: 'Shop Now',
    ctaTo: '/shop?category=Dairy+%26+Eggs',
    imageUrl: '/src/assets/images/hero_dairy_bakery_1797496520812.jpg',
    imageAlt: 'Farmstead glass milk bottles, crusty sourdough loaf, aged cheddar, and wildflower honey',
  },
  {
    id: 'slide-3',
    kicker: 'Smart Pantry & Express Checkout',
    heading: 'Plan weekly baskets in minutes with AI-guided grocery picks.',
    description:
      'Compare store offers, apply instant discounts, and check out seamlessly via Cash on Delivery or Stripe.',
    ctaLabel: 'Shop Now',
    ctaTo: '/shop?discountedOnly=true',
    imageUrl: '/src/assets/images/hero_pantry_express_1797496520263.jpg',
    imageAlt: 'Eco-friendly grocery delivery crate packed with olive oil, coffee beans, apples, and avocados',
  },
];

const BENEFITS = [
  {
    icon: Sprout,
    title: 'Fresh & Quality Products',
    description:
      'Produce and dairy sourced daily from vetted neighborhood farms and artisan food makers with strict cold-chain care.',
  },
  {
    icon: BadgePercent,
    title: 'Affordable Prices',
    description:
      'Direct store partnerships keep everyday staples fairly priced, with transparent weekly markdowns and zero hidden markups.',
  },
  {
    icon: Truck,
    title: 'Fast Home Delivery',
    description:
      'Reliable 30–55 minute neighborhood delivery slots and live order tracking from store preparation to your front door.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Payment System',
    description:
      'Pay safely online through Stripe or choose Cash on Delivery with instant transaction receipts.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01. Browse Local Stores',
    title: 'Discover curated aisles',
    description:
      'Filter fresh groceries by category, neighborhood store, or weekly savings—and build your weekly basket in seconds.',
  },
  {
    step: '02. Smart Cart & Checkout',
    title: 'Transparent totals',
    description:
      'Adjust quantities in real time, apply valid promo coupons, and choose Cash on Delivery or Stripe online payment.',
  },
  {
    step: '03. Track Every Milestone',
    title: 'From store shelf to doorstep',
    description:
      'Store managers confirm and pack your basket immediately while your dashboard updates live from Processing to Delivered.',
  },
];

interface HomeCatalogCache {
  featuredProducts: ProductRecord[];
  offerProducts: ProductRecord[];
  stores: StoreRecord[];
}

let homeCatalogCache: HomeCatalogCache | null = null;

export function HomePage() {
  const { addToCart, isInCart } = useCart();
  const [slideIndex, setSlideIndex] = useState(0);
  const [prevSlideIndex, setPrevSlideIndex] = useState<number | null>(null);
  const [featuredProducts, setFeaturedProducts] = useState<ProductRecord[]>(
    () => homeCatalogCache?.featuredProducts ?? []
  );
  const [offerProducts, setOfferProducts] = useState<ProductRecord[]>(
    () => homeCatalogCache?.offerProducts ?? []
  );
  const [stores, setStores] = useState<StoreRecord[]>(() => homeCatalogCache?.stores ?? []);
  const [loading, setLoading] = useState(() => homeCatalogCache === null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAddOffer = (offer: ProductRecord) => {
    addToCart(offer, 1);
  };

  useEffect(() => {
    const preloadTimer = window.setTimeout(() => {
      HERO_SLIDES.slice(1).forEach((slide) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = slide.imageUrl;
      });
    }, 1500);

    const timer = window.setInterval(() => {
      setSlideIndex((prev) => {
        setPrevSlideIndex(prev);
        return (prev + 1) % HERO_SLIDES.length;
      });
    }, 6000);
    return () => {
      window.clearTimeout(preloadTimer);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (!homeCatalogCache) {
          setLoading(true);
        }
        const [allProductsRes, storesRes] = await Promise.all([
          apiFetch<{ items: ProductRecord[] }>('/api/products?limit=all'),
          apiFetch<{ stores: StoreRecord[] }>('/api/stores'),
        ]);
        if (!active) return;

        const all = allProductsRes.items;
        const discountedSorted = [...all]
          .filter((p) => p.discountedPrice !== null && p.discountedPrice < p.regularPrice)
          .sort(
            (a, b) =>
              getDiscountPercent(b.regularPrice, b.discountedPrice) -
              getDiscountPercent(a.regularPrice, a.discountedPrice)
          );

        const nonDiscounted = all.filter(
          (p) => p.discountedPrice === null || p.discountedPrice >= p.regularPrice
        );
        const nonDiscountedIds = new Set(nonDiscounted.map((p) => p._id));
        const extraFeatured = [...all]
          .filter((p) => !nonDiscountedIds.has(p._id) && p.isFeatured)
          .concat(all.filter((p) => !nonDiscountedIds.has(p._id) && !p.isFeatured));

        const chosenFeatured = [...nonDiscounted, ...extraFeatured].slice(0, 4);
        const featuredIds = new Set(chosenFeatured.map((p) => p._id));
        const chosenOffers = discountedSorted
          .filter((p) => !featuredIds.has(p._id))
          .slice(0, 8);

        homeCatalogCache = {
          featuredProducts: chosenFeatured,
          offerProducts: chosenOffers,
          stores: storesRes.stores,
        };

        setFeaturedProducts(chosenFeatured);
        setOfferProducts(chosenOffers);
        setStores(storesRes.stores);
        setErrorMsg(null);
      } catch (err) {
        if (!active) return;
        if (!homeCatalogCache) {
          setErrorMsg((err as Error).message || 'Unable to load marketplace catalog.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const currentSlide = HERO_SLIDES[slideIndex];

  return (
    <div className="space-y-14 sm:space-y-20">
      {/* 1. Responsive 3-Slide Hero Section (layered preloaded crossfade, zero black flash) */}
      <section aria-label="Featured Grocery Campaigns" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
        <div className="relative rounded-2xl overflow-hidden border border-zinc-200 bg-[#1B2A22] min-h-[260px] sm:min-h-[440px] lg:min-h-[520px] flex items-end shadow-sm">
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === slideIndex;
            const isPrev = idx === prevSlideIndex;
            return (
              <motion.div
                key={slide.id}
                aria-hidden={!isActive}
                initial={false}
                animate={{
                  opacity: isActive || isPrev ? 1 : 0,
                  scale: isActive || isPrev ? 1 : 1.05,
                }}
                transition={{
                  opacity: { duration: isActive ? 0.9 : 0.2, ease: [0.22, 1, 0.36, 1] },
                  scale: { duration: 6.2, ease: 'easeOut' },
                }}
                style={{
                  zIndex: isActive ? 2 : isPrev ? 1 : 0,
                  pointerEvents: isActive ? 'auto' : 'none',
                }}
                className="absolute inset-0 will-change-transform"
              >
                <img
                  src={slide.imageUrl}
                  alt={slide.imageAlt}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  fetchPriority={idx === 0 ? 'high' : 'low'}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  className="hidden sm:block absolute inset-0 bg-gradient-to-r from-zinc-950/78 via-zinc-950/42 to-zinc-950/10"
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-zinc-950/78 via-zinc-950/22 to-transparent"
                  aria-hidden="true"
                />
              </motion.div>
            );
          })}

          <div className="relative z-10 w-full p-4 sm:p-10 lg:p-14">
            <motion.div
              key={currentSlide.id + '-copy'}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-2xl text-white"
            >
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
                className="hidden sm:block text-xs font-medium text-emerald-200 mb-3 tracking-wide"
              >
                {currentSlide.kicker}
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.15] text-balance mb-3 sm:mb-4 line-clamp-2 sm:line-clamp-none"
              >
                {currentSlide.heading}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="hidden sm:block text-base text-zinc-100 leading-relaxed max-w-xl mb-6"
              >
                {currentSlide.description}
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link
                  to={currentSlide.ctaTo}
                  className="group inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold shadow-md transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Featured Products (Dynamic) */}
      <motion.section
        initial={{ opacity: 1, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-emerald-800 mb-1.5">Curated Daily Aisles</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">
              Featured Grocery Essentials
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap"
          >
            <span>Explore Full Catalog</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {errorMsg ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            {errorMsg}
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
            No featured groceries are available yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {featuredProducts.slice(0, 4).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </motion.section>

      {/* 3. Special Offers (2 rows of 4 compact cards on desktop) */}
      <motion.section
        initial={{ opacity: 1, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0 }}
        transition={{ duration: 0.35 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-7 lg:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-7">
            <div>
              <p className="text-xs font-medium text-emerald-800 mb-1.5">Active Store Markdowns</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">
                Special Weekly Offers
              </h2>
            </div>
            <Link
              to="/shop?discountedOnly=true"
              className="inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors whitespace-nowrap"
            >
              <span>Shop All Deals</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {offerProducts.slice(0, 8).map((offer) => {
                const effective = getEffectiveUnitPrice(offer);
                const pct = getDiscountPercent(offer.regularPrice, offer.discountedPrice);
                const inCart = isInCart(offer._id);
                return (
                  <motion.article
                    key={offer._id}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.985 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                    className="group rounded-xl border border-zinc-200 bg-[#FAF9F6] overflow-hidden flex flex-col hover:border-emerald-300 hover:shadow-md transition-all duration-200"
                  >
                    <Link
                      to={`/products/${offer._id}`}
                      aria-label={`View details for ${offer.name}`}
                      className="relative block h-36 sm:h-40 bg-[#F4F1EA] overflow-hidden"
                    >
                      <img
                        src={offer.imageUrl}
                        alt={offer.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2.5 left-2.5 bg-emerald-900 text-white text-[11px] font-semibold px-2 py-0.5 rounded-md tabular-nums">
                        {pct}% Off
                      </span>
                    </Link>
                    <div className="p-3.5 flex-1 flex flex-col">
                      <p className="text-[11px] text-zinc-500 mb-1 truncate">
                        {offer.storeName} · {offer.unit}
                      </p>
                      <h3 className="text-sm font-semibold text-zinc-900 mb-2.5 line-clamp-2 min-h-[2.35rem]">
                        <Link to={`/products/${offer._id}`} className="hover:text-emerald-900 transition-colors">
                          {offer.name}
                        </Link>
                      </h3>
                      <div className="mt-auto pt-2.5 border-t border-zinc-200/70 space-y-2.5">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-sm sm:text-base font-semibold text-emerald-900 tabular-nums">
                            {formatCurrency(effective)}
                          </span>
                          <span className="font-mono text-xs text-zinc-400 line-through tabular-nums">
                            {formatCurrency(offer.regularPrice)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Link
                            to={`/products/${offer._id}`}
                            className="text-center px-2 py-1.5 rounded-lg border border-zinc-200 bg-white text-[11px] sm:text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300 transition-colors whitespace-nowrap"
                          >
                            View Details
                          </Link>
                          <button
                            type="button"
                            disabled={offer.stock <= 0 || inCart}
                            onClick={() => handleAddOffer(offer)}
                            className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                              inCart
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 cursor-default'
                                : offer.stock <= 0
                                ? 'bg-zinc-200 text-zinc-500 cursor-not-allowed'
                                : 'bg-emerald-900 text-white hover:bg-emerald-800 cursor-pointer active:scale-95'
                            }`}
                          >
                            {inCart ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>In Cart</span>
                              </>
                            ) : (
                              <span>{offer.stock > 0 ? 'Shop Now' : 'Out of Stock'}</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </motion.section>

      {/* 4. Why Choose GreenBasket? */}
      <motion.section
        initial={{ opacity: 1, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0 }}
        transition={{ duration: 0.35 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-emerald-800 mb-1.5">Built Around Real Groceries</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">
            Why Choose GreenBasket?
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-zinc-200 bg-white p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-900 mb-4">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-semibold text-zinc-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-zinc-600 leading-relaxed">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* 5. Additional Section A: How GreenBasket Works */}
      <motion.section
        initial={{ opacity: 1, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0 }}
        transition={{ duration: 0.35 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="border-t border-zinc-200 pt-14">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-emerald-800 mb-1.5">Simple Ordering Flow</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">
              How GreenBasket Connects Stores & Kitchens
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="space-y-2.5">
                <p className="text-xs font-semibold text-emerald-800">{item.step}</p>
                <h3 className="text-lg font-semibold text-zinc-900">{item.title}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 6. Additional Section B: Partnered Local Grocery Stores */}
      <motion.section
        initial={{ opacity: 1, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0 }}
        transition={{ duration: 0.35 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-emerald-800 mb-1.5">Local Store Directory</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">
              Partnered Neighborhood Stores
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap"
          >
            View All Store Inventory
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {stores.map((store) => (
            <article
              key={store._id}
              className="group rounded-2xl border border-zinc-200/90 bg-white overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-zinc-900/[0.06] hover:border-emerald-200"
            >
              <div>
                <Link
                  to={`/shop?storeId=${store._id}`}
                  className="block relative h-44 sm:h-48 w-full bg-[#184331] overflow-hidden"
                >
                  {store.coverPhotoUrl ? (
                    <img
                      src={store.coverPhotoUrl}
                      alt={`${store.name} banner`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  ) : null}
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 via-zinc-950/20 to-transparent pointer-events-none"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 flex items-center justify-between gap-3 text-white">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/95 truncate">
                      <MapPin className="h-3.5 w-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                      <span className="truncate">{store.neighborhood}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-white tabular-nums shrink-0">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                      <span>{store.rating.toFixed(1)}</span>
                    </span>
                  </div>
                </Link>

                <div className="p-5 sm:p-6">
                  <div className="flex items-start gap-3.5 mb-3">
                    {store.logoUrl ? (
                      <img
                        src={store.logoUrl}
                        alt={store.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 rounded-xl object-cover border border-zinc-200 bg-white shrink-0"
                      />
                    ) : (
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-100 shrink-0">
                        <StoreIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold text-zinc-900 leading-snug group-hover:text-emerald-900 transition-colors">
                        <Link to={`/shop?storeId=${store._id}`}>{store.name}</Link>
                      </h3>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-zinc-500">
                        <Clock className="h-3.5 w-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                        <span className="tabular-nums">Delivery {store.deliveryEta}</span>
                        <span aria-hidden="true">·</span>
                        <span>Local partner</span>
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-zinc-600 leading-relaxed line-clamp-2">
                    {store.description}
                  </p>
                </div>
              </div>

              <div className="px-5 sm:px-6 py-4 border-t border-zinc-100 bg-[#FAF9F6]/60">
                <Link
                  to={`/shop?storeId=${store._id}`}
                  className="flex items-center justify-between text-xs font-semibold text-emerald-900 group-hover:text-emerald-800"
                >
                  <span>Visit {store.name}</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </motion.section>
    </div>
  );
}
