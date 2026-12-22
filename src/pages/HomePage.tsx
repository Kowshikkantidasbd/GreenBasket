/**
 * Storefront Home Page
 *
 * Displays the auto-advancing hero banner, featured groceries, active offers,
 * partner stores, benefits, and a quick how-it-works guide. Optimized for
 * crisp mobile layout and ultra-smooth 60fps scrolling (zero scroll observers,
 * CSS content-visibility on off-screen sections, and lightweight cards).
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
  ShoppingBag,
} from 'lucide-react';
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
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 8500);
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
        const summary = await apiFetch<{
          featuredProducts: ProductRecord[];
          offerProducts: ProductRecord[];
          stores: StoreRecord[];
        }>('/api/storefront/summary');
        if (!active) return;

        homeCatalogCache = {
          featuredProducts: summary.featuredProducts,
          offerProducts: summary.offerProducts,
          stores: summary.stores,
        };
        setFeaturedProducts(summary.featuredProducts);
        setOfferProducts(summary.offerProducts);
        setStores(summary.stores);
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

  return (
    <div className="space-y-9 sm:space-y-16 lg:space-y-20 pb-4">
      {/* 1. Seamless Auto-Crossfading Hero Banner (no visible dots or abrupt swaps) */}
      <section aria-label="Featured Grocery Campaigns" className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-6">
        <div className="relative rounded-2xl overflow-hidden border border-zinc-200 bg-[#1B2A22] min-h-[218px] sm:min-h-[420px] lg:min-h-[500px] shadow-sm">
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === slideIndex;
            return (
              <div
                key={slide.id}
                aria-hidden={!isActive}
                className={`absolute inset-0 flex items-end transition-opacity duration-[1400ms] ease-in-out will-change-[opacity] ${
                  isActive ? 'opacity-100 z-[2]' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <img
                  src={slide.imageUrl}
                  alt={slide.imageAlt}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  fetchPriority={idx === 0 ? 'high' : 'low'}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                {/* Stronger mobile scrim keeps white headline crisp over bright package labels */}
                <div
                  className="absolute inset-0 bg-gradient-to-t from-emerald-950/92 via-emerald-950/50 to-emerald-950/10 sm:from-zinc-950/80 sm:via-zinc-950/28 sm:to-transparent"
                  aria-hidden="true"
                />
                <div
                  className="hidden sm:block absolute inset-0 bg-gradient-to-r from-zinc-950/78 via-zinc-950/42 to-zinc-950/10"
                  aria-hidden="true"
                />

                <div className="relative z-10 w-full p-4 sm:p-10 lg:p-14">
                  <div className="max-w-2xl text-white">
                    <p className="hidden sm:block text-xs font-medium text-emerald-200 mb-3 tracking-wide">
                      {slide.kicker}
                    </p>
                    {idx === 0 ? (
                      <h1 className="font-display text-[20px] sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.18] text-balance mb-3 sm:mb-4 drop-shadow-sm line-clamp-2 sm:line-clamp-none">
                        {slide.heading}
                      </h1>
                    ) : (
                      <p className="font-display text-[20px] sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.18] text-balance mb-3 sm:mb-4 drop-shadow-sm line-clamp-2 sm:line-clamp-none">
                        {slide.heading}
                      </p>
                    )}
                    <p className="hidden sm:block text-base text-zinc-100 leading-relaxed max-w-xl mb-6">
                      {slide.description}
                    </p>
                    <Link
                      to={slide.ctaTo}
                      tabIndex={isActive ? 0 : -1}
                      className="group inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2 sm:py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold shadow-md transition-colors whitespace-nowrap"
                    >
                      <span>{slide.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Featured Products (Compact 2-col mobile grid, 4-col desktop) */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-3 mb-4 sm:mb-7">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-emerald-800 mb-0.5 sm:mb-1.5">
              Curated Daily Aisles
            </p>
            <h2 className="font-display text-lg sm:text-3xl font-semibold text-zinc-900 leading-tight truncate">
              Featured Grocery Essentials
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap shrink-0"
          >
            <span className="sm:hidden">All</span>
            <span className="hidden sm:inline">Explore Full Catalog</span>
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          </Link>
        </div>

        {errorMsg ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
            {errorMsg}
          </div>
        ) : loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
            No featured groceries are available yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
            {featuredProducts.slice(0, 4).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Special Offers (cv-auto skips off-screen paint during fast scroll) */}
      <section className="cv-auto max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 sm:p-7 lg:p-8">
          <div className="flex items-end justify-between gap-3 mb-4 sm:mb-7">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-emerald-800 mb-0.5 sm:mb-1.5">
                Active Store Markdowns
              </p>
              <h2 className="font-display text-lg sm:text-3xl font-semibold text-zinc-900 leading-tight truncate">
                Special Weekly Offers
              </h2>
            </div>
            <Link
              to="/shop?discountedOnly=true"
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-emerald-900 text-white text-[11px] sm:text-xs font-semibold hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="sm:hidden">Deals</span>
              <span className="hidden sm:inline">Shop All Deals</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
              {offerProducts.slice(0, 8).map((offer) => {
                const effective = getEffectiveUnitPrice(offer);
                const pct = getDiscountPercent(offer.regularPrice, offer.discountedPrice);
                const inCart = isInCart(offer._id);
                return (
                  <article
                    key={offer._id}
                    className="group rounded-xl border border-zinc-200 bg-[#FAF9F6] overflow-hidden flex flex-col transition-shadow duration-150 sm:hover:border-emerald-300 sm:hover:shadow-md"
                  >
                    <Link
                      to={`/products/${offer._id}`}
                      aria-label={`View details for ${offer.name}`}
                      className="relative block h-28 sm:h-40 bg-[#F4F1EA] overflow-hidden"
                    >
                      <img
                        src={offer.imageUrl}
                        alt={offer.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover sm:group-hover:scale-105 sm:transition-transform sm:duration-300"
                      />
                      <span className="absolute top-2 left-2 bg-emerald-900 text-white text-[10px] sm:text-[11px] font-semibold px-1.5 sm:px-2 py-0.5 rounded-md tabular-nums">
                        {pct}% Off
                      </span>
                    </Link>
                    <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col">
                      <p className="text-[10px] sm:text-[11px] text-zinc-500 mb-0.5 sm:mb-1 truncate">
                        {offer.storeName}
                        <span className="hidden sm:inline"> · {offer.unit}</span>
                      </p>
                      <h3 className="text-[12.5px] sm:text-sm font-semibold text-zinc-900 mb-2 line-clamp-2 min-h-[2.1rem] sm:min-h-[2.35rem] leading-snug">
                        <Link to={`/products/${offer._id}`} className="hover:text-emerald-900 transition-colors">
                          {offer.name}
                        </Link>
                      </h3>
                      <div className="mt-auto pt-2 border-t border-zinc-200/70 space-y-2">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-[13px] sm:text-base font-semibold text-emerald-900 tabular-nums">
                            {formatCurrency(effective)}
                          </span>
                          <span className="font-mono text-[10px] sm:text-xs text-zinc-400 line-through tabular-nums">
                            {formatCurrency(offer.regularPrice)}
                          </span>
                        </div>
                        <div className="flex sm:grid sm:grid-cols-2 gap-1.5 sm:gap-2">
                          <Link
                            to={`/products/${offer._id}`}
                            className="hidden sm:inline-flex items-center justify-center px-2 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300 transition-colors whitespace-nowrap"
                          >
                            View Details
                          </Link>
                          <button
                            type="button"
                            disabled={offer.stock <= 0 || inCart}
                            onClick={() => handleAddOffer(offer)}
                            className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap active:scale-[0.98] ${
                              inCart
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 cursor-default'
                                : offer.stock <= 0
                                ? 'bg-zinc-200 text-zinc-500 cursor-not-allowed'
                                : 'bg-emerald-900 text-white hover:bg-emerald-800 cursor-pointer'
                            }`}
                          >
                            {inCart ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>In Cart</span>
                              </>
                            ) : (
                              <>
                                <ShoppingBag className="h-3.5 w-3.5 sm:hidden" aria-hidden="true" />
                                <span className="sm:hidden">{offer.stock > 0 ? 'Add' : 'Out'}</span>
                                <span className="hidden sm:inline">{offer.stock > 0 ? 'Shop Now' : 'Out of Stock'}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. Why Choose GreenBasket? */}
      <section className="cv-auto max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-4 sm:mb-8">
          <p className="text-[11px] sm:text-xs font-medium text-emerald-800 mb-0.5 sm:mb-1.5">
            Built Around Real Groceries
          </p>
          <h2 className="font-display text-lg sm:text-3xl font-semibold text-zinc-900">
            Why Choose GreenBasket?
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-zinc-200 bg-white p-3.5 sm:p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-900 mb-2.5 sm:mb-4">
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-[13px] sm:text-base font-semibold text-zinc-900 mb-1 sm:mb-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-[11.5px] sm:text-sm text-zinc-600 leading-relaxed line-clamp-3 sm:line-clamp-none">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. How GreenBasket Works */}
      <section className="cv-auto max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="border-t border-zinc-200 pt-8 sm:pt-14">
          <div className="max-w-2xl mb-4 sm:mb-8">
            <p className="text-[11px] sm:text-xs font-medium text-emerald-800 mb-0.5 sm:mb-1.5">
              Simple Ordering Flow
            </p>
            <h2 className="font-display text-lg sm:text-3xl font-semibold text-zinc-900 leading-tight">
              How GreenBasket Connects Stores & Kitchens
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-8">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="space-y-1 sm:space-y-2.5 rounded-xl bg-white sm:bg-transparent border border-zinc-200/80 sm:border-0 p-3.5 sm:p-0">
                <p className="text-[11px] sm:text-xs font-semibold text-emerald-800">{item.step}</p>
                <h3 className="text-sm sm:text-lg font-semibold text-zinc-900">{item.title}</h3>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Partnered Local Grocery Stores (Compact 2×2 mobile grid, 4-col desktop) */}
      <section className="cv-auto max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-3 mb-4 sm:mb-7">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-emerald-800 mb-0.5 sm:mb-1.5">
              Local Store Directory
            </p>
            <h2 className="font-display text-lg sm:text-3xl font-semibold text-zinc-900 leading-tight truncate">
              Partnered Neighborhood Stores
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-xs sm:text-sm font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap shrink-0"
          >
            <span className="sm:hidden">View All</span>
            <span className="hidden sm:inline">View All Store Inventory</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
          {stores.map((store) => (
            <article
              key={store._id}
              className="group rounded-2xl border border-zinc-200/90 bg-white overflow-hidden flex flex-col justify-between transition-shadow duration-150 sm:hover:shadow-lg sm:hover:border-emerald-200"
            >
              <div>
                <Link
                  to={`/shop?storeId=${store._id}`}
                  className="block relative h-28 sm:h-44 w-full bg-[#184331] overflow-hidden"
                >
                  {store.coverPhotoUrl ? (
                    <img
                      src={store.coverPhotoUrl}
                      alt={`${store.name} banner`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover sm:transition-transform sm:duration-300 sm:group-hover:scale-105"
                    />
                  ) : null}
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 via-zinc-950/20 to-transparent pointer-events-none"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-2 sm:p-3.5 flex items-center justify-between gap-2 text-white">
                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-medium text-white/95 truncate">
                      <MapPin className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                      <span className="truncate">{store.neighborhood}</span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-xs font-mono font-semibold text-white tabular-nums shrink-0">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                      <span>{store.rating.toFixed(1)}</span>
                    </span>
                  </div>
                </Link>

                <div className="p-2.5 sm:p-5">
                  <div className="flex items-start gap-2 sm:gap-3 mb-0 sm:mb-2.5">
                    {store.logoUrl ? (
                      <img
                        src={store.logoUrl}
                        alt={store.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl object-cover border border-zinc-200 bg-white shrink-0"
                      />
                    ) : (
                      <span className="inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg sm:rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-100 shrink-0">
                        <StoreIcon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-display text-[13px] sm:text-base font-semibold text-zinc-900 leading-snug line-clamp-2 sm:line-clamp-1 group-hover:text-emerald-900 transition-colors">
                        <Link to={`/shop?storeId=${store._id}`}>{store.name}</Link>
                      </h3>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] sm:text-xs text-zinc-500 truncate">
                        <Clock className="h-3 w-3 text-zinc-400 shrink-0" aria-hidden="true" />
                        <span className="tabular-nums">{store.deliveryEta}</span>
                      </p>
                    </div>
                  </div>
                  <p className="hidden sm:block text-sm text-zinc-600 leading-relaxed line-clamp-2">
                    {store.description}
                  </p>
                </div>
              </div>

              <div className="px-2.5 sm:px-5 py-2 sm:py-3 border-t border-zinc-100 bg-[#FAF9F6]/60">
                <Link
                  to={`/shop?storeId=${store._id}`}
                  className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-emerald-900 group-hover:text-emerald-800"
                >
                  <span className="truncate">Visit Store</span>
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
