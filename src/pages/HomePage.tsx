import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  BadgePercent,
  Sprout,
  Store as StoreIcon,
  MapPin,
  RefreshCw,
  Star,
  Clock,
} from 'lucide-react';
import type { ProductRecord, StoreRecord } from '../types/index.ts';
import { apiFetch } from '../lib/api.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductCardSkeleton } from '../components/LoadingSkeletons.tsx';

const HERO_SLIDES = [
  {
    id: 'slide-1',
    kicker: 'Local Harvest',
    heading: 'Fresh groceries, delivered today.',
    description: 'Hand-picked produce from neighborhood farms, packed chilled and delivered in under an hour.',
    ctaLabel: 'Shop Now',
    ctaTo: '/shop',
    imageUrl: '/src/assets/images/hero_fresh_harvest_1797496521078.jpg',
    imageAlt: 'Woven market basket filled with fresh kale, heirloom tomatoes, and citrus on a sunlit counter',
  },
  {
    id: 'slide-2',
    kicker: 'Daily Bakery',
    heading: 'Morning dairy & warm sourdough.',
    description: 'Small-batch creamery milk, pasture eggs, and hearth-baked loaves delivered fresh every morning.',
    ctaLabel: 'Shop Now',
    ctaTo: '/shop?category=Dairy+%26+Eggs',
    imageUrl: '/src/assets/images/hero_dairy_bakery_1797496520812.jpg',
    imageAlt: 'Farmstead glass milk bottles, crusty sourdough loaf, aged cheddar, and wildflower honey',
  },
  {
    id: 'slide-3',
    kicker: 'Weekly Deals',
    heading: 'Smart savings, fast checkout.',
    description: 'Enjoy transparent weekly markdowns, promo coupons, and free delivery on orders $45+.',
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

  const loadCatalog = useCallback(async () => {
    try {
      if (!homeCatalogCache) {
        setLoading(true);
      }
      setErrorMsg(null);
      const summary = await apiFetch<{
        featuredProducts: ProductRecord[];
        offerProducts: ProductRecord[];
        stores: StoreRecord[];
      }>('/api/storefront/summary');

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
      if (!homeCatalogCache) {
        const raw = (err as Error).message || '';
        setErrorMsg(
          /failed to fetch|networkerror|load failed/i.test(raw)
            ? 'Unable to connect to the GreenBasket store right now. Please tap Retry.'
            : raw || 'Unable to load marketplace catalog.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  return (
    <div className="space-y-9 sm:space-y-16 lg:space-y-20 pb-4">
      <section aria-label="Featured Grocery Campaigns" className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-6">
        <div className="relative rounded-2xl overflow-hidden border border-zinc-200 bg-[#1B2A22] min-h-[200px] sm:min-h-[280px] md:min-h-[320px] lg:min-h-[420px] shadow-sm">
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
                <div
                  className="absolute inset-0 bg-gradient-to-t from-emerald-950/88 via-emerald-950/38 to-transparent sm:from-zinc-950/76 sm:via-zinc-950/24 sm:to-transparent"
                  aria-hidden="true"
                />
                <div
                  className="hidden sm:block absolute inset-0 bg-gradient-to-r from-zinc-950/68 via-zinc-950/28 to-transparent"
                  aria-hidden="true"
                />

                <div className="relative z-10 w-full p-4 sm:p-7 md:p-9 lg:p-14">
                  <div className="max-w-lg text-white">
                    <p className="text-[11px] sm:text-xs font-medium text-emerald-200 mb-1 sm:mb-2 tracking-wide">
                      {slide.kicker}
                    </p>
                    {idx === 0 ? (
                      <h1 className="font-display text-[20px] sm:text-3xl md:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.15] text-balance mb-1.5 sm:mb-3 drop-shadow-sm">
                        {slide.heading}
                      </h1>
                    ) : (
                      <p className="font-display text-[20px] sm:text-3xl md:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.15] text-balance mb-1.5 sm:mb-3 drop-shadow-sm">
                        {slide.heading}
                      </p>
                    )}
                    <p className="text-[11.5px] sm:text-sm md:text-[15px] text-white/90 leading-snug sm:leading-relaxed max-w-md mb-2.5 sm:mb-5 line-clamp-2 sm:line-clamp-none drop-shadow-sm">
                      {slide.description}
                    </p>
                    <Link
                      to={slide.ctaTo}
                      tabIndex={isActive ? 0 : -1}
                      className="group inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold shadow-md transition-colors whitespace-nowrap"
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

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8"
      >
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
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-red-800">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => void loadCatalog()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800 transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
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
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="cv-auto max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8"
      >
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
              {offerProducts.slice(0, 8).map((offer) => (
                <ProductCard key={offer._id} product={offer} variant="offer" />
              ))}
            </div>
          )}
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="cv-auto max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8"
      >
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
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="cv-auto max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8"
      >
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
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="cv-auto max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8"
      >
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
      </motion.section>
    </div>
  );
}
