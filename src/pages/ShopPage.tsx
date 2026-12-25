/**
 * Shop / Catalog Page
 *
 * Provides debounced keyword search, category/store/stock/discount/price filters,
 * sorting, and server-backed pagination synced with the browser URL query string.
 */

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  PackageOpen,
  Store as StoreIcon,
  MapPin,
  Clock,
  Star,
  Camera,
  X,
  Loader2,
  Upload,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { ProductRecord, StoreRecord } from '../types/index.ts';
import { apiFetch } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductCardSkeleton } from '../components/LoadingSkeletons.tsx';
import { PageActionBar } from '../components/PageActionBar.tsx';

interface ProductsResponse {
  items: ProductRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  categories: string[];
}

const STORE_COVER_PRESETS = [
  {
    label: 'Fresh Harvest',
    url: '/src/assets/images/hero_fresh_harvest_1797496521078.jpg',
  },
  {
    label: 'Dairy & Bakery',
    url: '/src/assets/images/hero_dairy_bakery_1797496520812.jpg',
  },
  {
    label: 'Pantry Express',
    url: '/src/assets/images/hero_pantry_express_1797496520263.jpg',
  },
];

const shopProductsCache = new Map<string, ProductsResponse>();
let shopStoresCache: StoreRecord[] | null = null;

const PAGE_SIZE = 12;

function buildInitialQueryKey(sp: URLSearchParams): string {
  const params = new URLSearchParams();
  const s = sp.get('search')?.trim();
  const c = sp.get('category');
  const st = sp.get('storeId');
  const so = sp.get('sort');
  const pg = Math.max(1, Number(sp.get('page')) || 1);
  if (s) params.set('search', s);
  if (c && c !== 'All') params.set('category', c);
  if (st && st !== 'All') params.set('storeId', st);
  if (so && so !== 'featured') params.set('sort', so);
  if (sp.get('inStockOnly') === 'true') params.set('inStockOnly', 'true');
  if (sp.get('discountedOnly') === 'true') params.set('discountedOnly', 'true');
  if (pg > 1) params.set('page', String(pg));
  params.set('limit', String(PAGE_SIZE));
  return params.toString();
}

export function ShopPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [storeId, setStoreId] = useState(searchParams.get('storeId') || 'All');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [inStockOnly, setInStockOnly] = useState(searchParams.get('inStockOnly') === 'true');
  const [discountedOnly, setDiscountedOnly] = useState(
    searchParams.get('discountedOnly') === 'true'
  );
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
  const prevFiltersKeyRef = React.useRef(
    JSON.stringify([
      searchParams.get('search') || '',
      searchParams.get('category') || 'All',
      searchParams.get('storeId') || 'All',
      searchParams.get('sort') || 'featured',
      searchParams.get('inStockOnly') === 'true',
      searchParams.get('discountedOnly') === 'true',
    ])
  );

  const initialCache = shopProductsCache.get(buildInitialQueryKey(searchParams));
  const [data, setData] = useState<ProductsResponse>(
    () =>
      initialCache ?? {
        items: [],
        total: 0,
        page: 1,
        limit: PAGE_SIZE,
        totalPages: 1,
        categories: [],
      }
  );
  const [stores, setStores] = useState<StoreRecord[]>(() => shopStoresCache ?? []);
  const [loading, setLoading] = useState(() => !initialCache);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editStoreOpen, setEditStoreOpen] = useState(false);
  const [draftCover, setDraftCover] = useState('');
  const [draftLogo, setDraftLogo] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [savingStore, setSavingStore] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const handleStoreImageUpload = async (file: File, target: 'cover' | 'logo') => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      showToast('Please choose a JPG, PNG, WebP, or GIF image.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be 5 MB or smaller.', 'error');
      return;
    }
    const setBusy = target === 'cover' ? setUploadingCover : setUploadingLogo;
    try {
      setBusy(true);
      const formData = new FormData();
      formData.append('image', file);
      const json = await apiFetch<{ display_url?: string; url?: string }>('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const uploadedUrl = json.display_url || json.url;
      if (!uploadedUrl) throw new Error('Upload service did not return an image URL.');
      if (target === 'cover') {
        setDraftCover(uploadedUrl);
      } else {
        setDraftLogo(uploadedUrl);
      }
      showToast('Image uploaded successfully!', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Could not upload image.', 'error');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    void apiFetch<{ stores: StoreRecord[] }>('/api/stores')
      .then((res) => {
        if (!active) return;
        shopStoresCache = res.stores;
        setStores(res.stores);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const currentFiltersKey = JSON.stringify([
      debouncedSearch.trim(),
      category,
      storeId,
      sort,
      inStockOnly,
      discountedOnly,
    ]);
    if (currentFiltersKey !== prevFiltersKeyRef.current) {
      prevFiltersKeyRef.current = currentFiltersKey;
      if (page !== 1) {
        setPage(1);
        return;
      }
    }

    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (category !== 'All') params.set('category', category);
    if (storeId !== 'All') params.set('storeId', storeId);
    if (sort !== 'featured') params.set('sort', sort);
    if (inStockOnly) params.set('inStockOnly', 'true');
    if (discountedOnly) params.set('discountedOnly', 'true');
    if (page > 1) params.set('page', String(page));

    const nextQuery = params.toString();
    const currentQuery = window.location.search.startsWith('?')
      ? window.location.search.slice(1)
      : window.location.search;
    if (nextQuery !== currentQuery) {
      setSearchParams(params, { replace: true });
    }

    const apiParams = new URLSearchParams(params);
    apiParams.set('page', String(page));
    apiParams.set('limit', String(PAGE_SIZE));
    const queryKey = apiParams.toString();
    const cached = shopProductsCache.get(queryKey);

    let active = true;
    if (cached) {
      setData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setErrorMsg(null);
    apiFetch<ProductsResponse>(`/api/products?${queryKey}`)
      .then((res) => {
        if (!active) return;
        shopProductsCache.set(queryKey, res);
        setData(res);
      })
      .catch((err) => {
        if (!active) return;
        if (!cached) {
          setErrorMsg((err as Error).message || 'Failed to load grocery products.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, category, storeId, sort, inStockOnly, discountedOnly, page, setSearchParams]);

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setCategory('All');
    setStoreId('All');
    setSort('featured');
    setInStockOnly(false);
    setDiscountedOnly(false);
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(data.totalPages || 1, nextPage));
    if (clamped === page) return;
    setPage(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeStore = storeId !== 'All' ? stores.find((s) => s._id === storeId) || null : null;
  const canEditStore = Boolean(
    user &&
      activeStore &&
      (user.role === 'admin' ||
        (user.role === 'manager' &&
          (user.storeId === activeStore._id || activeStore.managerId === user._id)))
  );

  const openStoreEditor = () => {
    if (!activeStore) return;
    setDraftCover(activeStore.coverPhotoUrl || STORE_COVER_PRESETS[0].url);
    setDraftLogo(activeStore.logoUrl || '');
    setDraftDesc(activeStore.description || '');
    setEditStoreOpen(true);
  };

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore) return;
    try {
      setSavingStore(true);
      const res = await apiFetch<{ store: StoreRecord }>(`/api/stores/${activeStore._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          coverPhotoUrl: draftCover.trim(),
          logoUrl: draftLogo.trim(),
          description: draftDesc.trim(),
        }),
      });
      setStores((prev) => {
        const next = prev.map((s) => (s._id === res.store._id ? res.store : s));
        shopStoresCache = next;
        return next;
      });
      setEditStoreOpen(false);
      showToast('Store profile updated.', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Could not update store profile.', 'error');
    } finally {
      setSavingStore(false);
    }
  };

  const categoryTabs = ['All', ...data.categories];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-10 space-y-5 sm:space-y-8">
      {/* Store Profile Banner (shown when browsing a specific partner store) */}
      {activeStore ? (
        <div className="space-y-3">
          {/* Clean back + cart navigation bar positioned above the store banner */}
          <PageActionBar
            backLabel="All Stores"
            onBackClick={() => setStoreId('All')}
            rightSlot={
              canEditStore ? (
                <button
                  type="button"
                  onClick={openStoreEditor}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Edit Store Images</span>
                  <span className="sm:hidden">Edit</span>
                </button>
              ) : undefined
            }
          />

          <section className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-sm">
          <div className="relative h-36 sm:h-44 md:h-48 lg:h-60 w-full bg-[#184331] overflow-hidden">
            <img
              src={activeStore.coverPhotoUrl || STORE_COVER_PRESETS[0].url}
              alt={`${activeStore.name} cover`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-zinc-950/65 via-zinc-950/15 to-transparent"
              aria-hidden="true"
            />

            {canEditStore && (
              <button
                type="button"
                onClick={openStoreEditor}
                className="absolute bottom-3.5 right-3.5 sm:bottom-4 sm:right-4 inline-flex items-center gap-1.5 rounded-lg bg-white/95 hover:bg-white text-zinc-900 px-3.5 py-2 text-xs font-semibold shadow-md transition-colors cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5 text-emerald-900" aria-hidden="true" />
                <span>Edit Cover Photo</span>
              </button>
            )}
          </div>

          <div className="px-4 sm:px-6 pb-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4 min-w-0">
                {activeStore.logoUrl ? (
                  <img
                    src={activeStore.logoUrl}
                    alt={`${activeStore.name} logo`}
                    referrerPolicy="no-referrer"
                    className="-mt-10 sm:-mt-12 h-20 w-20 sm:h-24 sm:w-24 rounded-2xl object-cover border-4 border-white bg-white shadow-md shrink-0"
                  />
                ) : (
                  <span className="-mt-10 sm:-mt-12 h-20 w-20 sm:h-24 sm:w-24 rounded-2xl bg-emerald-900 text-white border-4 border-white shadow-md flex items-center justify-center shrink-0">
                    <StoreIcon className="h-8 w-8 sm:h-9 sm:w-9" aria-hidden="true" />
                  </span>
                )}
                <div className="min-w-0 sm:pt-3 sm:pb-0.5">
                  <p className="text-xs font-medium text-emerald-800 mb-0.5">Partner Store Profile</p>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900 leading-tight">
                    {activeStore.name}
                  </h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-zinc-600 sm:pb-1 shrink-0">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF9F6] border border-zinc-200 px-2.5 py-1.5 font-medium text-zinc-800">
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                  <span className="tabular-nums">{activeStore.rating.toFixed(1)}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF9F6] border border-zinc-200 px-2.5 py-1.5 font-medium text-zinc-700">
                  <Clock className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                  <span>{activeStore.deliveryEta}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF9F6] border border-zinc-200 px-2.5 py-1.5 font-medium text-zinc-700">
                  <MapPin className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                  <span>{activeStore.neighborhood}</span>
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-4 border-t border-zinc-100">
              <p className="text-sm text-zinc-600 max-w-2xl leading-relaxed line-clamp-1 sm:line-clamp-2">
                {activeStore.description}
              </p>
              <span className="text-xs sm:text-sm text-zinc-500 tabular-nums shrink-0 font-medium">
                {data.total} {data.total === 1 ? 'product' : 'products'} available
              </span>
            </div>
          </div>
        </section>
        </div>
      ) : (
        <div className="space-y-4">
          <PageActionBar backLabel="Back" backTo="/" />
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 sm:gap-4 border-b border-zinc-200 pb-4 sm:pb-6">
            <div>
              <p className="text-xs font-medium text-emerald-800 mb-1">Marketplace Catalog</p>
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-zinc-900">
                Fresh Groceries & Pantry Staples
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-zinc-500 tabular-nums">
              {data.total === 0
                ? '0 products found'
                : `Showing ${(data.page - 1) * data.limit + 1}–${Math.min(
                    data.page * data.limit,
                    data.total
                  )} of ${data.total} products`}
            </p>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="rounded-xl border border-zinc-200 bg-white p-3.5 sm:p-5 space-y-3 sm:space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-2.5 sm:gap-3">
          {/* Search + Reset inline on mobile/tablet so Reset never becomes a giant full-width bar */}
          <div className="col-span-2 lg:col-span-5 flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="shop-search" className="sr-only">
                Search groceries
              </label>
              <Search
                className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="shop-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search groceries or stores..."
                className="w-full rounded-lg border border-zinc-200 bg-[#FAF9F6] pl-9 pr-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-800"
              />
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="lg:hidden inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 bg-[#FAF9F6] text-xs font-semibold text-zinc-700 hover:bg-zinc-100 shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="col-span-1 lg:col-span-3">
            <label htmlFor="shop-store" className="sr-only">
              Filter by store
            </label>
            <select
              id="shop-store"
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-[#FAF9F6] px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm text-zinc-800 focus:outline-none focus:border-emerald-800 truncate"
            >
              <option value="All">All Stores</option>
              {stores.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-1 lg:col-span-3">
            <label htmlFor="shop-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="shop-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-[#FAF9F6] px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm text-zinc-800 focus:outline-none focus:border-emerald-800 truncate"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="discount-desc">Biggest Savings</option>
            </select>
          </div>

          <div className="hidden lg:flex lg:col-span-1 items-center">
            <button
              type="button"
              onClick={resetFilters}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2.5 border-t border-zinc-100">
          {/* Single-row swipeable category buttons on mobile, wrapped on desktop */}
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5 sm:pb-0 -mx-0.5 px-0.5"
            role="group"
            aria-label="Category filter"
          >
            {categoryTabs.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  category === cat
                    ? 'bg-emerald-900 text-white border-emerald-900 shadow-xs'
                    : 'bg-[#FAF9F6] text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-zinc-700 shrink-0">
            <label className="inline-flex items-center gap-2 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded border-zinc-300 text-emerald-900 focus:ring-emerald-800"
              />
              <span>In stock only</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={discountedOnly}
                onChange={(e) => setDiscountedOnly(e.target.checked)}
                className="rounded border-zinc-300 text-emerald-900 focus:ring-emerald-800"
              />
              <span>Special offers only</span>
            </label>
          </div>
        </div>
      </div>

      {/* Full Product Grid */}
      {errorMsg ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {errorMsg}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-12 text-center space-y-3">
          <PackageOpen className="h-10 w-10 text-zinc-400 mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-zinc-900">No matching groceries found</h2>
          <p className="text-sm text-zinc-500 max-w-md mx-auto">
            Try clearing your search keyword or switching category filters to browse all available products.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
          >
            Show All Products
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
            {data.items.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <nav
              aria-label="Shop pagination"
              className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-zinc-200"
            >
              <p className="text-xs text-zinc-500 tabular-nums">
                Page <span className="font-semibold text-zinc-900">{data.page}</span> of{' '}
                <span className="font-semibold text-zinc-900">{data.totalPages}</span> ({data.total} total)
              </p>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={data.page <= 1}
                  onClick={() => handlePageChange(data.page - 1)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    aria-current={pageNum === data.page ? 'page' : undefined}
                    onClick={() => handlePageChange(pageNum)}
                    className={`h-9 min-w-[36px] px-2.5 rounded-lg border text-xs font-semibold tabular-nums cursor-pointer transition-colors ${
                      pageNum === data.page
                        ? 'border-emerald-900 bg-emerald-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-emerald-700 hover:text-emerald-900'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={data.page >= data.totalPages}
                  onClick={() => handlePageChange(data.page + 1)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </nav>
          )}
        </div>
      )}

      {/* Edit Store Profile & Cover Photo Modal (Manager/Admin only) */}
      {editStoreOpen && activeStore && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit store profile and cover photo"
          onClick={() => setEditStoreOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-sm px-4"
        >
          <form
            onSubmit={handleSaveStore}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 space-y-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setEditStoreOpen(false)}
              aria-label="Close store editor"
              className="absolute top-3.5 right-3.5 h-8 w-8 rounded-lg inline-flex items-center justify-center text-zinc-500 hover:bg-zinc-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="pr-8">
              <p className="text-xs font-medium text-emerald-800">Store Profile</p>
              <h2 className="font-display text-xl font-semibold text-zinc-900">
                Customize {activeStore.name}
              </h2>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-zinc-700">Choose a Cover Photo Preset</p>
              <div className="grid grid-cols-3 gap-2">
                {STORE_COVER_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setDraftCover(preset.url)}
                    className={`relative rounded-lg overflow-hidden border-2 aspect-[16/10] cursor-pointer ${
                      draftCover === preset.url
                        ? 'border-emerald-800 ring-2 ring-emerald-200'
                        : 'border-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-zinc-950/65 text-[10px] font-medium text-white py-0.5 text-center truncate px-1">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="store-cover-input" className="text-xs font-medium text-zinc-700">
                  Cover Photo URL
                </label>
                <label
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 text-[11px] font-semibold cursor-pointer transition-colors ${
                    uploadingCover ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  {uploadingCover ? (
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{uploadingCover ? 'Uploading...' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    disabled={uploadingCover}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleStoreImageUpload(file, 'cover');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <input
                id="store-cover-input"
                type="text"
                value={draftCover}
                onChange={(e) => setDraftCover(e.target.value)}
                placeholder="https://example.com/store-cover.jpg"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="store-logo-input" className="text-xs font-medium text-zinc-700">
                  Store Logo / Profile Photo (Optional)
                </label>
                <label
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 text-[11px] font-semibold cursor-pointer transition-colors ${
                    uploadingLogo ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  {uploadingLogo ? (
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    disabled={uploadingLogo}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleStoreImageUpload(file, 'logo');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <input
                id="store-logo-input"
                type="text"
                value={draftLogo}
                onChange={(e) => setDraftLogo(e.target.value)}
                placeholder="https://example.com/store-logo.jpg"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label htmlFor="store-desc-input" className="block text-xs font-medium text-zinc-700 mb-1">
                Store Description
              </label>
              <textarea
                id="store-desc-input"
                rows={2}
                value={draftDesc}
                onChange={(e) => setDraftDesc(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditStoreOpen(false)}
                className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingStore}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {savingStore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Store Profile</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
