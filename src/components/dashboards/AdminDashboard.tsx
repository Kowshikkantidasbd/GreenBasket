/**
 * Admin Dashboard
 *
 * Platform-wide workspace for viewing aggregated KPIs and sales charts,
 * activating/deactivating store managers, auditing transactions, and creating coupons.
 */

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  LayoutGrid,
  Users,
  Receipt,
  TicketPercent,
  UserCircle,
  Loader2,
  PackageOpen,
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
import type { CouponRecord, PublicUser, TransactionRecord } from '../../types/index.ts';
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

type AdminTab = 'overview' | 'managers' | 'transactions' | 'coupons' | 'profile';

export function AdminDashboard() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState<AdminTab>(() =>
    searchParams.get('tab') === 'profile' ? 'profile' : 'overview'
  );
  const [data, setData] = useState<AdminDashboardData | null>(null);

  useEffect(() => {
    const requestedTab = searchParams.get('tab');
    if (requestedTab === 'profile' || requestedTab === 'managers' || requestedTab === 'transactions' || requestedTab === 'coupons' || requestedTab === 'overview') {
      setTab(requestedTab);
    }
  }, [searchParams]);
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState('15');
  const [couponMin, setCouponMin] = useState('25');
  const [creatingCoupon, setCreatingCoupon] = useState(false);

  const loadDashboard = async (statusFilter = paymentFilter) => {
    try {
      setLoading(true);
      const res = await apiFetch<AdminDashboardData>(
        `/api/admin/dashboard?paymentStatus=${encodeURIComponent(statusFilter)}`
      );
      setData(res);
    } catch (err) {
      showToast((err as Error).message || 'Could not load Admin Dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard(paymentFilter);
  }, [paymentFilter]);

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
          onSelect={setTab}
        />

        <div className="lg:col-span-9 min-w-0 space-y-6">
          {loading ? (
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
          ) : (
            <ProfileSection />
          )}
        </div>
      </div>
    </div>
  );
}
