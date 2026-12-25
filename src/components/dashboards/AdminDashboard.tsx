/**
 * Admin Dashboard
 *
 * Platform-wide workspace for viewing aggregated KPIs and sales charts,
 * activating/deactivating store managers, auditing transactions, and creating coupons.
 */

import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  LayoutGrid,
  Users,
  Receipt,
  TicketPercent,
  UserCircle,
  Loader2,
  PackageOpen,
  Store as StoreIcon,
  Camera,
  Upload,
  X,
  ExternalLink,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { CouponRecord, PublicUser, StoreRecord, TransactionRecord } from '../../types/index.ts';
import { apiFetch } from '../../lib/api.ts';
import { formatCurrency } from '../../lib/pricing.ts';
import { useToast } from '../../context/ToastContext.tsx';
import { DashboardSkeleton } from '../LoadingSkeletons.tsx';
import { DashboardSidebar } from './DashboardSidebar.tsx';
import { ProfileSection } from './ProfileSection.tsx';

interface AdminDashboardData {
  overview: {
    totalCustomers: number;
    totalStoreManagers: number;
    totalStores: number;
    totalProducts: number;
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    totalRevenue: number;
  };
  managers: PublicUser[];
  transactions: TransactionRecord[];
  salesChart: Array<{ label: string; revenue: number; orders: number }>;
  categoryChart: Array<{ category: string; count: number; revenue: number }>;
  coupons: CouponRecord[];
}

type AdminTab = 'overview' | 'stores' | 'managers' | 'transactions' | 'coupons' | 'profile';

const ADMIN_STORE_PRESETS = [
  { label: 'Fresh Harvest', url: '/src/assets/images/hero_fresh_harvest_1797496521078.jpg' },
  { label: 'Dairy & Bakery', url: '/src/assets/images/hero_dairy_bakery_1797496520812.jpg' },
  { label: 'Pantry Express', url: '/src/assets/images/hero_pantry_express_1797496520263.jpg' },
];

export function AdminDashboard() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState<AdminTab>(() => {
    const t = searchParams.get('tab');
    if (t === 'profile' || t === 'stores' || t === 'managers' || t === 'transactions' || t === 'coupons') {
      return t;
    }
    return 'overview';
  });
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stores, setStores] = useState<StoreRecord[]>([]);
  const [editingStore, setEditingStore] = useState<StoreRecord | null>(null);
  const [draftCover, setDraftCover] = useState('');
  const [draftLogo, setDraftLogo] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [savingStore, setSavingStore] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    const requestedTab = searchParams.get('tab');
    if (
      requestedTab === 'profile' ||
      requestedTab === 'stores' ||
      requestedTab === 'managers' ||
      requestedTab === 'transactions' ||
      requestedTab === 'coupons' ||
      requestedTab === 'overview'
    ) {
      setTab(requestedTab);
    }
  }, [searchParams]);

  const selectTab = (nextTab: AdminTab) => {
    setTab(nextTab);
    const nextParams = new URLSearchParams(searchParams);
    if (nextTab === 'overview') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', nextTab);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const [paymentFilter, setPaymentFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState('15');
  const [couponMin, setCouponMin] = useState('25');
  const [creatingCoupon, setCreatingCoupon] = useState(false);

  const loadDashboard = async (statusFilter = paymentFilter, showSkeleton = false) => {
    try {
      if (showSkeleton || !data) setLoading(true);
      setLoadError(null);
      const [res, storesRes] = await Promise.all([
        apiFetch<AdminDashboardData>(
          `/api/admin/dashboard?paymentStatus=${encodeURIComponent(statusFilter)}`
        ),
        apiFetch<{ stores: StoreRecord[] }>('/api/stores'),
      ]);
      setData(res);
      setStores(storesRes.stores);
    } catch (err) {
      const msg = (err as Error).message || 'Could not load Admin Dashboard.';
      setLoadError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard(paymentFilter, true);
  }, [paymentFilter]);

  const openStoreEditor = (store: StoreRecord) => {
    setEditingStore(store);
    setDraftCover(store.coverPhotoUrl || ADMIN_STORE_PRESETS[0].url);
    setDraftLogo(store.logoUrl || '');
    setDraftDesc(store.description || '');
  };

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

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStore) return;
    try {
      setSavingStore(true);
      const res = await apiFetch<{ store: StoreRecord }>(`/api/stores/${editingStore._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          coverPhotoUrl: draftCover.trim(),
          logoUrl: draftLogo.trim(),
          description: draftDesc.trim(),
        }),
      });
      setStores((prev) => prev.map((s) => (s._id === res.store._id ? res.store : s)));
      setEditingStore(null);
      showToast('Store images & profile updated.', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Could not update store.', 'error');
    } finally {
      setSavingStore(false);
    }
  };

  const handleToggleManager = async (managerId: string) => {
    try {
      const res = await apiFetch<{ manager: PublicUser }>(
        `/api/admin/managers/${managerId}/toggle`,
        { method: 'PATCH' }
      );
      showToast(
        `${res.manager.name} is now ${res.manager.isActive ? 'active' : 'deactivated'}.`,
        'info'
      );
      await loadDashboard();
    } catch (err) {
      showToast((err as Error).message || 'Failed to update manager status.', 'error');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreatingCoupon(true);
      await apiFetch('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: couponCode,
          discountPercent: Number(couponPercent),
          minOrderAmount: Number(couponMin),
          maxUses: 200,
        }),
      });
      showToast(`Coupon ${couponCode.toUpperCase()} created.`, 'success');
      setCouponCode('');
      await loadDashboard();
    } catch (err) {
      showToast((err as Error).message || 'Could not create coupon.', 'error');
    } finally {
      setCreatingCoupon(false);
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutGrid }> = [
    { id: 'overview', label: 'Admin Overview', icon: LayoutGrid },
    { id: 'stores', label: 'Manage Stores & Images', icon: StoreIcon },
    { id: 'managers', label: 'Manage Store Managers', icon: Users },
    { id: 'transactions', label: 'Manage Transactions', icon: Receipt },
    { id: 'coupons', label: 'Discount Coupons', icon: TicketPercent },
    { id: 'profile', label: 'Admin Profile', icon: UserCircle },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <DashboardSidebar
          kicker="Platform Control"
          title="Admin Console"
          activeTab={tab}
          items={navItems}
          onSelect={selectTab}
        />

        <div className="lg:col-span-9 min-w-0 space-y-6">
          {tab === 'profile' ? (
            <ProfileSection />
          ) : loading ? (
            <DashboardSkeleton />
          ) : tab === 'overview' && data ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Total Customers</p>
                  <p className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                    {data.overview.totalCustomers}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Store Managers</p>
                  <p className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                    {data.overview.totalStoreManagers}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Total Stores</p>
                  <p className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                    {data.overview.totalStores}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Total Products</p>
                  <p className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                    {data.overview.totalProducts}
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
                  <p className="text-xs text-zinc-500 mb-2">Delivered Orders</p>
                  <p className="font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
                    {data.overview.deliveredOrders}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <p className="text-xs text-zinc-500 mb-2">Total Revenue (Paid)</p>
                  <p className="font-mono text-2xl font-semibold text-emerald-900 tabular-nums">
                    {formatCurrency(data.overview.totalRevenue)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
                  <h2 className="text-base font-semibold text-zinc-900 mb-4">
                    Platform Order Volume & Revenue
                  </h2>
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
                </div>

                <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
                  <h2 className="text-base font-semibold text-zinc-900 mb-4">
                    Catalog SKUs by Category
                  </h2>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.categoryChart} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                        <XAxis
                          dataKey="category"
                          interval={0}
                          tickFormatter={(value: string) => (value.length > 9 ? value.split(' ')[0] : value)}
                          tick={{ fontSize: 11, fill: '#52525B' }}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#52525B' }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#166534" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          ) : tab === 'stores' ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 className="text-lg font-semibold text-zinc-900">
                      Partner Stores & Images ({stores.length})
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Upload cover banners, store logos, and update store descriptions.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {stores.map((store) => (
                    <div
                      key={store._id}
                      className="rounded-xl border border-zinc-200 bg-[#FAF9F6] overflow-hidden flex flex-col"
                    >
                      <div className="relative h-32 bg-[#184331] overflow-hidden">
                        <img
                          src={store.coverPhotoUrl || ADMIN_STORE_PRESETS[0].url}
                          alt={`${store.name} cover`}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/60 to-transparent" />
                        <span className="absolute bottom-2.5 left-3 text-white text-sm font-semibold drop-shadow-sm">
                          {store.name}
                        </span>
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <p className="text-xs text-zinc-600 line-clamp-2">{store.description}</p>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-200/80">
                          <Link
                            to={`/shop?storeId=${store._id}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-emerald-900"
                          >
                            <span>View</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openStoreEditor(store)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer transition-colors"
                          >
                            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit Images</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : tab === 'managers' && data ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-semibold text-zinc-900">
                Registered Store Managers ({data.managers.length})
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-zinc-200 text-xs text-zinc-500">
                    <tr>
                      <th className="py-2.5 pr-4 font-medium">Manager</th>
                      <th className="py-2.5 pr-4 font-medium">Email</th>
                      <th className="py-2.5 pr-4 font-medium">Assigned Store</th>
                      <th className="py-2.5 pr-4 font-medium">Account Status</th>
                      <th className="py-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {data.managers.map((mgr) => (
                      <tr key={mgr._id}>
                        <td className="py-3.5 pr-4 font-medium text-zinc-900">{mgr.name}</td>
                        <td className="py-3.5 pr-4 text-xs text-zinc-600">{mgr.email}</td>
                        <td className="py-3.5 pr-4 text-zinc-700">{mgr.storeName || '—'}</td>
                        <td className="py-3.5 pr-4 text-xs font-semibold whitespace-nowrap">
                          <span className={mgr.isActive ? 'text-emerald-800' : 'text-red-700'}>
                            {mgr.isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void handleToggleManager(mgr._id)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                              mgr.isActive
                                ? 'border-red-200 text-red-700 hover:bg-red-50'
                                : 'border-emerald-200 text-emerald-800 hover:bg-emerald-50'
                            }`}
                          >
                            {mgr.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'transactions' && data ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-zinc-900">
                  Payment Transactions ({data.transactions.length})
                </h2>

                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter transactions">
                  {['All', 'Paid', 'Unpaid', 'Failed', 'Cancelled'].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setPaymentFilter(status)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                        paymentFilter === status
                          ? 'bg-emerald-900 text-white'
                          : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {data.transactions.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <PackageOpen className="h-10 w-10 text-zinc-400 mx-auto" />
                  <p className="text-sm text-zinc-500">
                    No payment transactions match the selected status.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="border-b border-zinc-200 text-xs text-zinc-500">
                      <tr>
                        <th className="py-2.5 pr-4 font-medium">Transaction ID</th>
                        <th className="py-2.5 pr-4 font-medium">Order Number</th>
                        <th className="py-2.5 pr-4 font-medium">Customer</th>
                        <th className="py-2.5 pr-4 font-medium">Method</th>
                        <th className="py-2.5 pr-4 font-medium">Payment Status</th>
                        <th className="py-2.5 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {data.transactions.map((txn) => (
                        <tr key={txn._id}>
                          <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-zinc-900 whitespace-nowrap">
                            {txn.transactionId}
                          </td>
                          <td className="py-3.5 pr-4 font-mono text-xs text-zinc-700 whitespace-nowrap">
                            {txn.orderNumber}
                          </td>
                          <td className="py-3.5 pr-4 text-zinc-700">{txn.customerName}</td>
                          <td className="py-3.5 pr-4 text-xs text-zinc-600 whitespace-nowrap">{txn.paymentMethod}</td>
                          <td className="py-3.5 pr-4 text-xs font-semibold whitespace-nowrap">
                            <span
                              className={
                                txn.paymentStatus === 'Paid'
                                  ? 'text-emerald-800'
                                  : txn.paymentStatus === 'Failed'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                              }
                            >
                              {txn.paymentStatus}
                            </span>
                          </td>
                          <td className="py-3.5 text-right font-mono font-semibold text-zinc-900 tabular-nums whitespace-nowrap">
                            {formatCurrency(txn.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : tab === 'coupons' && data ? (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateCoupon}
                className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4"
              >
                <h2 className="text-lg font-semibold text-zinc-900">Create Discount Coupon</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Code</label>
                    <input
                      type="text"
                      required
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="SPRING20"
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Discount (%)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="80"
                      required
                      value={couponPercent}
                      onChange={(e) => setCouponPercent(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Min Order ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={couponMin}
                      onChange={(e) => setCouponMin(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={creatingCoupon}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                >
                  {creatingCoupon && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Create Coupon</span>
                </button>
              </form>

              <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
                <h3 className="text-base font-semibold text-zinc-900 mb-4">Active Coupons</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {data.coupons.map((c) => (
                    <div key={c._id} className="rounded-lg border border-zinc-200 p-4 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-semibold text-emerald-900">
                          {c.code}
                        </span>
                        <span className="text-xs font-semibold text-zinc-700 tabular-nums">
                          {c.discountPercent}% off
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 tabular-nums">
                        Min order {formatCurrency(c.minOrderAmount)} · Used {c.usedCount}/{c.maxUses}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : !loading && !data ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center space-y-3">
              <p className="text-base font-semibold text-zinc-900">
                Could not load admin dashboard data
              </p>
              <p className="text-sm text-zinc-500">
                {loadError || 'Please try refreshing this section.'}
              </p>
              <button
                type="button"
                onClick={() => void loadDashboard(paymentFilter, true)}
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Store Image & Profile Editor Modal */}
      {editingStore && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${editingStore.name} images`}
          onClick={() => setEditingStore(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={handleSaveStore}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 space-y-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setEditingStore(null)}
              aria-label="Close store editor"
              className="absolute top-3.5 right-3.5 h-8 w-8 rounded-lg inline-flex items-center justify-center text-zinc-500 hover:bg-zinc-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="pr-8">
              <p className="text-xs font-medium text-emerald-800">Admin Store Control</p>
              <h2 className="font-display text-xl font-semibold text-zinc-900">
                {editingStore.name}
              </h2>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-zinc-700">Cover Presets</p>
              <div className="grid grid-cols-3 gap-2">
                {ADMIN_STORE_PRESETS.map((preset) => (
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
                    <img src={preset.url} alt={preset.label} className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-zinc-950/65 text-[10px] font-medium text-white py-0.5 text-center truncate px-1">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="admin-store-cover" className="text-xs font-medium text-zinc-700">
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
                id="admin-store-cover"
                type="text"
                value={draftCover}
                onChange={(e) => setDraftCover(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="admin-store-logo" className="text-xs font-medium text-zinc-700">
                  Store Logo (Optional)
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
                id="admin-store-logo"
                type="text"
                value={draftLogo}
                onChange={(e) => setDraftLogo(e.target.value)}
                placeholder="https://example.com/logo.png"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label htmlFor="admin-store-desc" className="block text-xs font-medium text-zinc-700 mb-1">
                Description
              </label>
              <textarea
                id="admin-store-desc"
                rows={2}
                value={draftDesc}
                onChange={(e) => setDraftDesc(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingStore(null)}
                className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingStore || uploadingCover || uploadingLogo}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {savingStore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Store</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
