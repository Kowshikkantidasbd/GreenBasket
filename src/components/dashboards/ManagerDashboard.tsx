/**
 * Store Manager Dashboard
 *
 * Store-scoped workspace for viewing sales KPIs, managing store branding,
 * creating/editing/deleting products (with ImgBB image upload + URL fallback),
 * and advancing order fulfillment statuses.
 */

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  LayoutGrid,
  Store,
  PlusCircle,
  ClipboardList,
  UserCircle,
  Pencil,
  Trash2,
  Loader2,
  PackageOpen,
  Upload,
  ArrowLeft,
  ChevronDown,
  Check,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { OrderRecord, OrderStatus, ProductRecord, PublicUser, StoreRecord } from '../../types/index.ts';
import { apiFetch, setInMemoryToken } from '../../lib/api.ts';
import { formatCurrency, getEffectiveUnitPrice } from '../../lib/pricing.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import { DashboardSkeleton } from '../LoadingSkeletons.tsx';
import { DashboardSidebar } from './DashboardSidebar.tsx';
import { ProfileSection } from './ProfileSection.tsx';

interface ManagerDashboardData {
  overview: {
    totalProducts: number;
    availableProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalSales: number;
  };
  products: ProductRecord[];
  orders: OrderRecord[];
  salesChart: Array<{ label: string; revenue: number; orders: number }>;
  store: StoreRecord | null;
}

type ManagerTab = 'overview' | 'store' | 'add' | 'orders' | 'profile';

const CATEGORIES = [
  'Fresh Produce',
  'Dairy & Eggs',
  'Artisan Bakery',
  'Pantry Staples',
  'Beverages',
  'Seafood & Protein',
];

const IMAGE_PRESETS = [
  { label: 'Organic Produce Studio', url: '/src/assets/images/product_organic_produce_1797496521435.jpg' },
  { label: 'Artisan Dairy & Eggs', url: '/src/assets/images/product_artisan_dairy_1797496521754.jpg' },
  { label: 'Sourdough & Honey Pantry', url: '/src/assets/images/product_bakery_pantry_1797496518272.jpg' },
  { label: 'Valencia Oranges', url: '/src/assets/images/product_valencia_oranges_1797537708005.jpg' },
  { label: 'Highland Coffee Beans', url: '/src/assets/images/product_coffee_beans_1797537707512.jpg' },
  { label: 'Greek Strained Yogurt', url: '/src/assets/images/product_greek_yogurt_1797537710835.jpg' },
  { label: 'Basmati Rice Sack', url: '/src/assets/images/product_basmati_rice_1797537709018.jpg' },
  { label: 'Fresh Berry Punnet', url: '/src/assets/images/product_fresh_berries_1797537709848.jpg' },
  { label: 'Pacific Salmon Fillet', url: '/src/assets/images/product_salmon_fillet_1797537710285.jpg' },
];

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

interface ImagePresetDropdownProps {
  value: string;
  onChange: (url: string) => void;
}

/** Custom GreenBasket dropdown with thumbnail previews (avoids native OS popup overlapping navbar). */
function ImagePresetDropdown({ value, onChange }: ImagePresetDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const selectedPreset = IMAGE_PRESETS.find((p) => p.url === value) || null;

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-left text-sm text-zinc-900 hover:border-emerald-700 focus:outline-none focus:border-emerald-800 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0">
          {selectedPreset ? (
            <img
              src={selectedPreset.url}
              alt=""
              className="h-5 w-6 rounded object-cover shrink-0 border border-zinc-200"
            />
          ) : null}
          <span className="truncate">
            {selectedPreset ? selectedPreset.label : 'Custom / Uploaded Image'}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-zinc-500 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1.5 z-40 max-h-56 overflow-y-auto no-scrollbar rounded-xl border border-zinc-200 bg-white py-1.5 shadow-lg"
        >
          {IMAGE_PRESETS.map((preset) => {
            const isSelected = preset.url === value;
            return (
              <li key={preset.url}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(preset.url);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 text-emerald-950 font-medium'
                      : 'text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={preset.url}
                      alt=""
                      className="h-7 w-9 rounded-md object-cover shrink-0 border border-zinc-200 bg-[#F4F1EA]"
                    />
                    <span className="truncate">{preset.label}</span>
                  </span>
                  {isSelected && (
                    <Check className="h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function ManagerDashboard() {
  const { user, refreshAuth } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState<ManagerTab>(() => {
    const t = searchParams.get('tab');
    return t === 'profile' || t === 'orders' || t === 'store' || t === 'add' ? t : 'overview';
  });
  const [data, setData] = useState<ManagerDashboardData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const requestedTab = searchParams.get('tab');
    if (requestedTab === 'profile' || requestedTab === 'orders' || requestedTab === 'store' || requestedTab === 'add' || requestedTab === 'overview') {
      setTab(requestedTab);
    }
  }, [searchParams]);

  const selectTab = (nextTab: ManagerTab) => {
    setTab(nextTab);
    const nextParams = new URLSearchParams(searchParams);
    if (nextTab === 'overview') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', nextTab);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const resolvedStoreName =
    data?.store?.name ||
    (user?.storeName && user.storeName.trim() !== 'Assigned Store' ? user.storeName.trim() : '');

  const [name, setName] = useState('');
  const [storeNameInput, setStoreNameInput] = useState(resolvedStoreName);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('1 kg');
  const [regularPrice, setRegularPrice] = useState('');
  const [discountedPrice, setDiscountedPrice] = useState('');
  const [stock, setStock] = useState('25');
  const [imageUrl, setImageUrl] = useState(IMAGE_PRESETS[0].url);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (resolvedStoreName) {
      setStoreNameInput((prev) => (prev && prev !== 'Assigned Store' ? prev : resolvedStoreName));
    }
  }, [resolvedStoreName]);

  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState<ProductRecord | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [uploadingAddImg, setUploadingAddImg] = useState(false);
  const [uploadingEditImg, setUploadingEditImg] = useState(false);

  const uploadProductImage = async (
    file: File,
    target: 'add' | 'edit'
  ) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      showToast('Please choose a JPG, PNG, WebP, or GIF image.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be 5 MB or smaller.', 'error');
      return;
    }
    const setBusy = target === 'add' ? setUploadingAddImg : setUploadingEditImg;
    try {
      setBusy(true);
      const formData = new FormData();
      formData.append('image', file);
      const json = await apiFetch<{
        display_url?: string;
        url?: string;
        message?: string;
      }>('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const uploadedUrl = json.display_url || json.url;
      if (!uploadedUrl) {
        throw new Error('Upload service did not return an image URL.');
      }
      if (target === 'add') {
        setImageUrl(uploadedUrl);
      } else {
        setEditingProduct((prev) => (prev ? { ...prev, imageUrl: uploadedUrl } : prev));
      }
      showToast('Image uploaded successfully!', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Could not upload product image.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const loadDashboard = async (showSkeleton = false) => {
    try {
      if (showSkeleton || !data) setLoading(true);
      setLoadError(null);
      const res = await apiFetch<ManagerDashboardData>('/api/manager/dashboard');
      setData(res);
    } catch (err) {
      const msg = (err as Error).message || 'Could not load Store Manager dashboard.';
      setLoadError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard(true);
  }, []);

  // Silently refresh orders & KPIs every 20s so new customer orders appear live
  useEffect(() => {
    if (tab !== 'overview' && tab !== 'orders') return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      void apiFetch<ManagerDashboardData>('/api/manager/dashboard')
        .then((res) => setData(res))
        .catch(() => {});
    }, 20_000);
    return () => window.clearInterval(interval);
  }, [tab]);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(regularPrice);
    const parsedDisc = discountedPrice !== '' ? Number(discountedPrice) : null;
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      showToast('Please enter a valid regular price greater than 0.', 'error');
      return;
    }
    if (parsedDisc !== null && (Number.isNaN(parsedDisc) || parsedDisc <= 0 || parsedDisc >= parsedPrice)) {
      showToast('Discounted price must be lower than the regular price.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiFetch<{
        product: ProductRecord;
        store?: StoreRecord;
        user?: PublicUser;
        token?: string;
      }>('/api/manager/products', {
        method: 'POST',
        body: JSON.stringify({
          name,
          storeName: storeNameInput.trim() || undefined,
          category,
          description,
          unit,
          regularPrice: parsedPrice,
          discountedPrice: parsedDisc,
          stock: Number(stock),
          imageUrl,
        }),
      });
      if (res.token) {
        setInMemoryToken(res.token);
      }
      if (res.store?.name) {
        setStoreNameInput(res.store.name);
      }
      if (res.user) {
        void refreshAuth();
      }
      showToast(`${name} added to your store catalog!`, 'success');
      setName('');
      setDescription('');
      setRegularPrice('');
      setDiscountedPrice('');
      setStock('25');
      await loadDashboard();
      selectTab('store');
    } catch (err) {
      showToast((err as Error).message || 'Could not add product.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      setSavingEdit(true);
      await apiFetch(`/api/manager/products/${editingProduct._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editingProduct.name,
          category: editingProduct.category,
          description: editingProduct.description,
          unit: editingProduct.unit,
          regularPrice: editingProduct.regularPrice,
          discountedPrice: editingProduct.discountedPrice,
          stock: editingProduct.stock,
          imageUrl: editingProduct.imageUrl,
        }),
      });
      showToast('Product updated.', 'success');
      setEditingProduct(null);
      await loadDashboard();
    } catch (err) {
      showToast((err as Error).message || 'Could not update product.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!deletingProduct) return;
    try {
      setDeletingBusy(true);
      await apiFetch(`/api/manager/products/${deletingProduct._id}`, { method: 'DELETE' });
      showToast(`Deleted ${deletingProduct.name}.`, 'info');
      setDeletingProduct(null);
      await loadDashboard();
    } catch (err) {
      showToast((err as Error).message || 'Failed to delete product.', 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleStatusChange = async (orderId: string, orderStatus: OrderStatus, orderNumber?: string) => {
    try {
      await apiFetch(`/api/manager/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ orderStatus }),
      });
      const label = orderNumber ? ` #${orderNumber}` : '';
      if (orderStatus === 'Confirmed') {
        showToast(`Order${label} confirmed! Customer has been notified.`, 'success');
      } else if (orderStatus === 'Delivered') {
        showToast(`Delivery confirmed for order${label}! Customer has been notified.`, 'success');
      } else {
        showToast(`Order${label} status updated to ${orderStatus}.`, 'success');
      }
      await loadDashboard();
    } catch (err) {
      showToast((err as Error).message || 'Could not update order status.', 'error');
    }
  };

  const navItems: Array<{ id: ManagerTab; label: string; icon: typeof LayoutGrid }> = [
    { id: 'overview', label: 'Manager Overview', icon: LayoutGrid },
    { id: 'store', label: 'My Store', icon: Store },
    { id: 'add', label: 'Add Products', icon: PlusCircle },
    { id: 'orders', label: 'Manage Orders', icon: ClipboardList },
    { id: 'profile', label: 'Manager Profile', icon: UserCircle },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <DashboardSidebar
          kicker="Store Manager"
          title={resolvedStoreName || (user?.name ? `${user.name}'s Store` : 'My Store')}
          activeTab={tab}
          items={navItems}
          onSelect={selectTab}
        />

        <div className="lg:col-span-9 min-w-0 space-y-6">
          {tab === 'profile' ? (
            <ProfileSection />
          ) : tab === 'add' ? null : loading ? (
            <DashboardSkeleton />
          ) : tab === 'overview' && data ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Total Products</p>
                  <p className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                    {data.overview.totalProducts}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Available Products</p>
                  <p className="font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
                    {data.overview.availableProducts}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Low Stock Products</p>
                  <p className="font-mono text-2xl font-semibold text-amber-700 tabular-nums">
                    {data.overview.lowStockProducts}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Out of Stock</p>
                  <p className="font-mono text-2xl font-semibold text-red-700 tabular-nums">
                    {data.overview.outOfStockProducts}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Total Orders</p>
                  <p className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                    {data.overview.totalOrders}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Pending Orders</p>
                  <p className="font-mono text-2xl font-semibold text-amber-700 tabular-nums">
                    {data.overview.pendingOrders}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Completed Orders</p>
                  <p className="font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
                    {data.overview.completedOrders}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Total Sales</p>
                  <p className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                    {formatCurrency(data.overview.totalSales)}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
                <h2 className="text-base font-semibold text-zinc-900 mb-4">
                  Store Sales Trend
                </h2>
                {data.salesChart.length === 0 ? (
                  <div className="h-44 flex items-center justify-center rounded-lg border border-dashed border-zinc-200 bg-[#FAF9F6] text-sm text-zinc-500">
                    No sales activity recorded yet. Orders placed for your store will appear here.
                  </div>
                ) : (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.salesChart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                        <XAxis dataKey="label" interval={0} tick={{ fontSize: 11, fill: '#52525B' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#52525B' }} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stroke="#14532D"
                          fill="#DCFCE7"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </>
          ) : tab === 'store' && data ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-zinc-900">
                    My Store Products ({data.products.length})
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Scoped exclusively to {user?.storeName || 'your store'}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => selectTab('add')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Add Product</span>
                </button>
              </div>

              {data.products.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <PackageOpen className="h-10 w-10 text-zinc-400 mx-auto" />
                  <p className="text-sm text-zinc-500">No products in your store yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[580px] text-left text-sm">
                    <thead className="border-b border-zinc-200 text-xs text-zinc-500">
                      <tr>
                        <th className="py-2.5 pr-4 font-medium">Product</th>
                        <th className="py-2.5 pr-4 font-medium">Category</th>
                        <th className="py-2.5 pr-4 font-medium">Price</th>
                        <th className="py-2.5 pr-4 font-medium">Stock</th>
                        <th className="py-2.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {data.products.map((prod) => (
                        <tr key={prod._id}>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={prod.imageUrl}
                                alt={prod.name}
                                referrerPolicy="no-referrer"
                                className="h-10 w-12 rounded-md object-cover bg-[#F4F1EA] shrink-0"
                              />
                              <div>
                                <p className="font-medium text-zinc-900">{prod.name}</p>
                                <p className="text-xs text-zinc-500">{prod.unit}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs text-zinc-600 whitespace-nowrap">{prod.category}</td>
                          <td className="py-3 pr-4 font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                            {formatCurrency(getEffectiveUnitPrice(prod))}
                            {prod.discountedPrice ? (
                              <span className="ml-1.5 text-zinc-400 line-through">
                                {formatCurrency(prod.regularPrice)}
                              </span>
                            ) : null}
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs tabular-nums whitespace-nowrap">
                            <span
                              className={
                                prod.stock <= 0
                                  ? 'text-red-700 font-semibold'
                                  : prod.stock <= 8
                                  ? 'text-amber-700 font-semibold'
                                  : 'text-emerald-800'
                              }
                            >
                              {prod.stock}
                            </span>
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                aria-label={`Edit ${prod.name}`}
                                onClick={() => setEditingProduct(prod)}
                                className="h-9 w-9 rounded-lg border border-zinc-200 bg-white flex items-center justify-center text-zinc-700 hover:border-emerald-700 hover:bg-emerald-50 hover:text-emerald-900 active:scale-95 transition-all cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${prod.name}`}
                                onClick={() => setDeletingProduct(prod)}
                                className="h-9 w-9 rounded-lg border border-zinc-200 bg-white flex items-center justify-center text-zinc-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 active:scale-95 transition-all cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {tab === 'add' ? (
            <form
              onSubmit={handleAddProduct}
              className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4 max-w-2xl"
            >
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => selectTab('store')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-[#FAF9F6] text-xs font-semibold text-zinc-700 hover:border-emerald-700 hover:text-emerald-900 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <h2 className="text-lg font-semibold text-zinc-900">Add New Grocery Product</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="add-prod-name" className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Product Name
                  </label>
                  <input
                    id="add-prod-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Organic Honeycrisp Apples"
                    className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="add-prod-store" className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Store Name
                  </label>
                  <input
                    id="add-prod-store"
                    type="text"
                    value={storeNameInput}
                    onChange={(e) => setStoreNameInput(e.target.value)}
                    placeholder={user?.name ? `${user.name}'s Store` : 'Your Store Name'}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="add-prod-cat" className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Grocery Category
                  </label>
                  <select
                    id="add-prod-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="add-prod-unit" className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Unit
                  </label>
                  <input
                    id="add-prod-unit"
                    type="text"
                    required
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="1 kg / 500 ml / 6 pcs"
                    className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="add-prod-desc" className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Product Description
                </label>
                <textarea
                  id="add-prod-desc"
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe origin, harvest freshness, and flavor notes..."
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="add-prod-price" className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Regular Price ($)
                  </label>
                  <input
                    id="add-prod-price"
                    type="number"
                    step="0.01"
                    min="0.1"
                    required
                    value={regularPrice}
                    onChange={(e) => setRegularPrice(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="add-prod-disc" className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Discounted Price ($)
                  </label>
                  <input
                    id="add-prod-disc"
                    type="number"
                    step="0.01"
                    min="0.1"
                    value={discountedPrice}
                    onChange={(e) => setDiscountedPrice(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="add-prod-stock" className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Available Stock
                  </label>
                  <input
                    id="add-prod-stock"
                    type="number"
                    min="0"
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-zinc-200 bg-[#FAF9F6] p-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <img
                    src={imageUrl}
                    alt="Product preview"
                    referrerPolicy="no-referrer"
                    className="h-20 w-24 rounded-lg object-cover border border-zinc-200 bg-white shrink-0"
                  />
                  <div className="space-y-1.5 flex-1">
                    <p className="text-xs font-semibold text-zinc-800">Product Image Upload</p>
                    <p className="text-[11px] text-zinc-500">
                      Upload a JPG, PNG, WebP, or GIF image (max 5 MB) to host via ImgBB, or use a preset/URL below.
                    </p>
                    <div className="pt-0.5">
                      <label
                        htmlFor="add-prod-file"
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-800 bg-white text-xs font-semibold text-emerald-900 hover:bg-emerald-50 transition-colors cursor-pointer ${
                          uploadingAddImg ? 'opacity-60 pointer-events-none' : ''
                        }`}
                      >
                        {uploadingAddImg ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{uploadingAddImg ? 'Uploading to ImgBB...' : 'Upload Image File'}</span>
                      </label>
                      <input
                        id="add-prod-file"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) void uploadProductImage(file, 'add');
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-200/80">
                  <div>
                    <p className="block text-xs font-medium text-zinc-700 mb-1">
                      Studio Image Preset
                    </p>
                    <ImagePresetDropdown value={imageUrl} onChange={setImageUrl} />
                  </div>
                  <div>
                    <label htmlFor="add-prod-img" className="block text-xs font-medium text-zinc-700 mb-1">
                      Optional Image URL (Fallback)
                    </label>
                    <input
                      id="add-prod-img"
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || uploadingAddImg}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Add Product</span>
              </button>
            </form>
          ) : tab === 'orders' && data ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-semibold text-zinc-900">
                Manage Store Orders ({data.orders.length})
              </h2>

              {data.orders.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <PackageOpen className="h-10 w-10 text-zinc-400 mx-auto" />
                  <p className="text-sm text-zinc-500">No incoming orders for your store yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="border-b border-zinc-200 text-xs text-zinc-500">
                      <tr>
                        <th className="py-2.5 pr-4 font-medium">Order &amp; Items</th>
                        <th className="py-2.5 pr-4 font-medium">Customer &amp; Delivery</th>
                        <th className="py-2.5 pr-4 font-medium">Date</th>
                        <th className="py-2.5 pr-4 font-medium">Payment</th>
                        <th className="py-2.5 pr-4 text-right font-medium">Amount</th>
                        <th className="py-2.5 text-right font-medium">Update Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {data.orders.map((ord) => (
                        <tr key={ord._id} className="align-top">
                          <td className="py-3.5 pr-4 max-w-[230px]">
                            <p className="font-mono text-xs font-semibold text-zinc-900 whitespace-nowrap">
                              {ord.orderNumber}
                            </p>
                            <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
                              {ord.items.map((item) => `${item.quantity}x ${item.name}`).join(', ')}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4 max-w-[220px]">
                            <p className="text-zinc-900 font-medium text-xs">{ord.customerName}</p>
                            {ord.deliveryInfo?.contactNumber && (
                              <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                                {ord.deliveryInfo.contactNumber}
                              </p>
                            )}
                            {ord.deliveryInfo?.deliveryAddress && (
                              <p className="text-[11px] text-zinc-500 leading-snug truncate" title={ord.deliveryInfo.deliveryAddress}>
                                {ord.deliveryInfo.deliveryAddress}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-zinc-500 tabular-nums whitespace-nowrap">
                            {new Date(ord.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-zinc-600 whitespace-nowrap">
                            {ord.paymentMethod} · {ord.paymentStatus}
                          </td>
                          <td className="py-3.5 pr-4 text-right font-mono font-semibold text-zinc-900 tabular-nums whitespace-nowrap">
                            {formatCurrency(ord.totalAmount)}
                          </td>
                          <td className="py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex flex-col items-end gap-1.5">
                              {ord.orderStatus === 'Pending' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleStatusChange(ord._id, 'Confirmed', ord.orderNumber)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                                >
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                  <span>Confirm Order</span>
                                </button>
                              )}
                              {ord.orderStatus !== 'Pending' &&
                                ord.orderStatus !== 'Delivered' &&
                                ord.orderStatus !== 'Cancelled' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleStatusChange(ord._id, 'Delivered', ord.orderNumber)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-600 transition-colors cursor-pointer"
                                  >
                                    <Check className="h-3 w-3" aria-hidden="true" />
                                    <span>Confirm Delivery</span>
                                  </button>
                                )}
                              <select
                                aria-label={`Update status for ${ord.orderNumber}`}
                                value={ord.orderStatus}
                                onChange={(e) =>
                                  void handleStatusChange(
                                    ord._id,
                                    e.target.value as OrderStatus,
                                    ord.orderNumber
                                  )
                                }
                                className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800"
                              >
                                {ORDER_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : tab !== 'profile' && !loading && !data ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center space-y-3">
              <p className="text-base font-semibold text-zinc-900">
                Could not load store manager data
              </p>
              <p className="text-sm text-zinc-500">
                {loadError || 'Please try refreshing this section.'}
              </p>
              <button
                type="button"
                onClick={() => void loadDashboard(true)}
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Edit Product Modal (opens right in view on both mobile & desktop) */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={handleUpdateProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto no-scrollbar rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-zinc-100">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-emerald-800">Edit Product</p>
                <h3 className="text-base font-semibold text-zinc-900 truncate">
                  {editingProduct.name}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close edit modal"
                onClick={() => setEditingProduct(null)}
                className="h-8 w-8 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="edit-prod-name" className="block text-xs font-medium text-zinc-700 mb-1">
                  Product Name
                </label>
                <input
                  id="edit-prod-name"
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-prod-price" className="block text-xs font-medium text-zinc-700 mb-1">
                    Regular Price ($)
                  </label>
                  <input
                    id="edit-prod-price"
                    type="number"
                    step="0.01"
                    min="0.1"
                    required
                    value={editingProduct.regularPrice}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        regularPrice: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="edit-prod-stock" className="block text-xs font-medium text-zinc-700 mb-1">
                    Stock Quantity
                  </label>
                  <input
                    id="edit-prod-stock"
                    type="number"
                    min="0"
                    required
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stock: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-[#FAF9F6] p-3.5 space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={editingProduct.imageUrl}
                    alt={editingProduct.name}
                    referrerPolicy="no-referrer"
                    className="h-14 w-16 rounded-lg object-cover border border-zinc-200 bg-white shrink-0"
                  />
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-xs font-semibold text-zinc-800">Product Image</p>
                    <label
                      htmlFor="edit-prod-file"
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-800 bg-white text-xs font-semibold text-emerald-900 hover:bg-emerald-50 cursor-pointer ${
                        uploadingEditImg ? 'opacity-60 pointer-events-none' : ''
                      }`}
                    >
                      {uploadingEditImg ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{uploadingEditImg ? 'Uploading...' : 'Upload File'}</span>
                    </label>
                    <input
                      id="edit-prod-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) void uploadProductImage(file, 'edit');
                      }}
                    />
                  </div>
                </div>

                <div>
                  <p className="block text-xs font-medium text-zinc-700 mb-1">
                    Studio Image Preset
                  </p>
                  <ImagePresetDropdown
                    value={editingProduct.imageUrl}
                    onChange={(nextUrl) =>
                      setEditingProduct({ ...editingProduct, imageUrl: nextUrl })
                    }
                  />
                </div>

                <div>
                  <label htmlFor="edit-prod-img" className="block text-xs font-medium text-zinc-700 mb-1">
                    Or Image URL (Fallback)
                  </label>
                  <input
                    id="edit-prod-img"
                    type="text"
                    value={editingProduct.imageUrl}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                    }
                    placeholder="https://..."
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-4 py-2 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit || uploadingEditImg}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Product Confirmation Modal */}
      {deletingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
          onClick={() => !deletingBusy && setDeletingProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-zinc-900">Delete product?</h3>
              <p className="text-sm text-zinc-600">
                Remove <span className="font-medium text-zinc-900">{deletingProduct.name}</span> from your store catalog. This cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingBusy}
                onClick={() => setDeletingProduct(null)}
                className="px-4 py-2 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={() => void handleConfirmDeleteProduct()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deletingBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{deletingBusy ? 'Deleting...' : 'Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
