/**
 * Customer Dashboard
 *
 * Displays order KPIs, recent orders, full order history (with cancellation for
 * eligible orders), wishlist shortcut, and profile settings.
 */

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  LayoutGrid,
  ShoppingBasket,
  ClipboardList,
  UserCircle,
  PackageOpen,
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  PackageCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { OrderRecord } from '../../types/index.ts';
import { apiFetch } from '../../lib/api.ts';
import { formatCurrency } from '../../lib/pricing.ts';
import { useCart } from '../../context/CartContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import { DashboardSkeleton } from '../LoadingSkeletons.tsx';
import { DashboardSidebar } from './DashboardSidebar.tsx';
import { ProfileSection } from './ProfileSection.tsx';

interface CustomerDashboardData {
  overview: {
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalSpent: number;
  };
  orders: OrderRecord[];
  recentOrders: OrderRecord[];
}

type CustomerTab = 'overview' | 'cart' | 'orders' | 'profile';

export function CustomerDashboard() {
  const { items, totals, updateQuantity, removeFromCart } = useCart();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState<CustomerTab>(() => {
    const t = searchParams.get('tab');
    return t === 'profile' || t === 'orders' || t === 'cart' ? t : 'overview';
  });
  const [data, setData] = useState<CustomerDashboardData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    const requestedTab = searchParams.get('tab');
    if (requestedTab === 'profile' || requestedTab === 'orders' || requestedTab === 'cart' || requestedTab === 'overview') {
      setTab(requestedTab);
    }
  }, [searchParams]);

  const selectTab = (nextTab: CustomerTab) => {
    setTab(nextTab);
    const nextParams = new URLSearchParams(searchParams);
    if (nextTab === 'overview') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', nextTab);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const loadDashboard = async (showSkeleton = false) => {
    try {
      if (showSkeleton || !data) setLoading(true);
      setLoadError(null);
      const res = await apiFetch<CustomerDashboardData>('/api/customer/dashboard');
      setData(res);
    } catch (err) {
      const msg = (err as Error).message || 'Could not load customer dashboard.';
      setLoadError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard(true);
  }, []);

  useEffect(() => {
    if (tab !== 'overview' && tab !== 'orders') return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      void apiFetch<CustomerDashboardData>('/api/customer/dashboard')
        .then((res) => setData(res))
        .catch(() => {});
    }, 20_000);
    return () => window.clearInterval(interval);
  }, [tab]);

  const handleCancelOrder = async (orderId: string) => {
    try {
      setCancellingId(orderId);
      await apiFetch(`/api/customer/orders/${orderId}/cancel`, { method: 'PATCH' });
      showToast('Order cancelled and stock restored.', 'info');
      await loadDashboard();
    } catch (err) {
      showToast((err as Error).message || 'Unable to cancel order.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const navItems: Array<{ id: CustomerTab; label: string; icon: typeof LayoutGrid }> = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'cart', label: `My Cart (${totals.totalQuantity})`, icon: ShoppingBasket },
    { id: 'orders', label: 'My Orders', icon: ClipboardList },
    { id: 'profile', label: 'Profile Management', icon: UserCircle },
  ];

  const statusChartData = data
    ? [
        { name: 'Pending', count: data.overview.pendingOrders, fill: '#B45309' },
        { name: 'Completed', count: data.overview.completedOrders, fill: '#14532D' },
        { name: 'Cancelled', count: data.overview.cancelledOrders, fill: '#71717A' },
      ]
    : [];

  const getOrderStatusClass = (status: string) => {
    if (status === 'Delivered' || status === 'Completed') {
      return 'text-emerald-800 bg-emerald-50 border-emerald-200/80';
    }
    if (status === 'Cancelled') {
      return 'text-zinc-600 bg-zinc-100 border-zinc-200';
    }
    return 'text-amber-800 bg-amber-50 border-amber-200/80';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <DashboardSidebar
          kicker="Customer Portal"
          title="My Dashboard"
          activeTab={tab}
          items={navItems}
          onSelect={selectTab}
        />

        {/* Main Content */}
        <div className="lg:col-span-9 min-w-0 space-y-6">
          {tab === 'profile' ? (
            <ProfileSection />
          ) : tab === 'cart' ? (
            null
          ) : loading ? (
            <DashboardSkeleton />
          ) : tab === 'overview' && data ? (
            <>
              {/* Overview KPI Cards */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 transition-all duration-200 hover:border-zinc-300 hover:shadow-md hover:shadow-zinc-900/[0.04]">
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <span className="text-xs font-medium text-zinc-500">Total Orders</span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-800 shrink-0">
                      <PackageCheck className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="font-mono text-3xl font-semibold text-zinc-900 tabular-nums leading-none">
                    {data.overview.totalOrders}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">All orders placed</p>
                </div>

                <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 transition-all duration-200 hover:border-amber-200 hover:shadow-md hover:shadow-amber-900/[0.05]">
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <span className="text-xs font-medium text-zinc-500">Pending Orders</span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700 shrink-0">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="font-mono text-3xl font-semibold text-amber-700 tabular-nums leading-none">
                    {data.overview.pendingOrders}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">Preparing or in transit</p>
                </div>

                <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 transition-all duration-200 hover:border-emerald-200 hover:shadow-md hover:shadow-emerald-900/[0.05]">
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <span className="text-xs font-medium text-zinc-500">Completed Orders</span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-900 shrink-0">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="font-mono text-3xl font-semibold text-emerald-900 tabular-nums leading-none">
                    {data.overview.completedOrders}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">Delivered successfully</p>
                </div>

                <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 transition-all duration-200 hover:border-zinc-300 hover:shadow-md hover:shadow-zinc-900/[0.04]">
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <span className="text-xs font-medium text-zinc-500">Cancelled Orders</span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-500 shrink-0">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="font-mono text-3xl font-semibold text-zinc-700 tabular-nums leading-none">
                    {data.overview.cancelledOrders}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">Refunded or restored</p>
                </div>
              </div>

              {/* Order Activity Breakdown Chart */}
              <div className="rounded-2xl border border-zinc-200/90 bg-white overflow-hidden">
                <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-zinc-900">
                      Order Activity Breakdown
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Summary of your orders by current fulfillment status.
                    </p>
                  </div>
                  <div className="sm:text-right rounded-xl bg-[#FAF9F6] border border-zinc-200/80 px-4 py-2.5 shrink-0">
                    <p className="text-[11px] font-medium text-zinc-500">Lifetime Spend</p>
                    <p className="font-mono text-xl font-semibold text-emerald-900 tabular-nums leading-tight mt-0.5">
                      {formatCurrency(data.overview.totalSpent)}
                    </p>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={statusChartData}
                        barSize={64}
                        margin={{ top: 10, right: 12, left: -20, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E4E4E7" />
                        <XAxis
                          dataKey="name"
                          interval={0}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: '#3F3F46', fontWeight: 500 }}
                        />
                        <YAxis
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: '#71717A' }}
                        />
                        <Tooltip
                          cursor={{ fill: '#FAF9F6' }}
                          contentStyle={{
                            borderRadius: '12px',
                            border: '1px solid #E4E4E7',
                            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.08)',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="count" radius={[10, 10, 0, 0]}>
                          {statusChartData.map((entry) => (
                            <Cell key={entry.name} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-zinc-100 flex flex-wrap items-center gap-5 text-xs text-zinc-600">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#B45309]" aria-hidden="true" />
                      <span>Pending ({data.overview.pendingOrders})</span>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#14532D]" aria-hidden="true" />
                      <span>Completed ({data.overview.completedOrders})</span>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#71717A]" aria-hidden="true" />
                      <span>Cancelled ({data.overview.cancelledOrders})</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="rounded-2xl border border-zinc-200/90 bg-white overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-zinc-100 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-zinc-900">
                      Recent Orders
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Latest purchases across partnered neighborhood stores.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab('orders')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap cursor-pointer"
                  >
                    <span>View All Orders</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {data.recentOrders.length === 0 ? (
                  <div className="px-6 py-10 text-center space-y-2">
                    <p className="text-sm text-zinc-500">No orders placed yet.</p>
                    <Link
                      to="/shop"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 hover:underline"
                    >
                      <span>Start browsing fresh groceries</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-left text-sm">
                      <thead className="bg-[#FAF9F6]/80 border-b border-zinc-100 text-xs text-zinc-500">
                        <tr>
                          <th className="py-3 pl-5 sm:pl-6 pr-4 font-medium">Order</th>
                          <th className="py-3 pr-4 font-medium">Store</th>
                          <th className="py-3 pr-4 font-medium">Status</th>
                          <th className="py-3 pr-5 sm:pr-6 text-right font-medium">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {data.recentOrders.map((ord) => (
                          <tr key={ord._id} className="hover:bg-[#FAF9F6]/70 transition-colors">
                            <td className="py-3.5 pl-5 sm:pl-6 pr-4 font-mono text-xs font-semibold text-zinc-900 whitespace-nowrap">
                              {ord.orderNumber}
                            </td>
                            <td className="py-3.5 pr-4 text-zinc-700 font-medium">
                              {ord.storeName}
                            </td>
                            <td className="py-3.5 pr-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getOrderStatusClass(
                                  ord.orderStatus
                                )}`}
                              >
                                {ord.orderStatus}
                              </span>
                            </td>
                            <td className="py-3.5 pr-5 sm:pr-6 text-right font-mono font-semibold text-zinc-900 tabular-nums whitespace-nowrap">
                              {formatCurrency(ord.totalAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : null}

          {tab === 'cart' ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-4">
                <h2 className="text-lg font-semibold text-zinc-900">My Cart</h2>
                <span className="font-mono text-sm text-zinc-600 tabular-nums">
                  {totals.totalQuantity} items · {formatCurrency(totals.finalPayable)}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm text-zinc-500">Your shopping cart is empty.</p>
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold"
                  >
                    <span>Shop Groceries</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 pb-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-14 w-16 rounded-lg object-cover bg-[#F4F1EA] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-900 truncate">{item.name}</p>
                          <p className="text-xs text-zinc-500 truncate">
                            {item.storeName} · {formatCurrency(item.unitPrice)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="inline-flex items-center rounded-lg border border-zinc-200">
                          <button
                            type="button"
                            aria-label={`Decrease ${item.name}`}
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                            className="h-8 w-8 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase ${item.name}`}
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            className="h-8 w-8 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="font-mono text-sm font-semibold w-16 text-right tabular-nums">
                          {formatCurrency(item.unitPrice * item.quantity)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => removeFromCart(item.productId)}
                          className="h-8 w-8 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                    <p className="text-sm text-zinc-600">
                      Estimated Total:{' '}
                      <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                        {formatCurrency(totals.finalPayable)}
                      </span>
                    </p>
                    <Link
                      to="/checkout"
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800"
                    >
                      <span>Proceed to Checkout</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ) : tab === 'orders' && data ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-semibold text-zinc-900">My Orders</h2>
              {data.orders.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <PackageOpen className="h-10 w-10 text-zinc-400 mx-auto" />
                  <p className="text-sm text-zinc-500">No orders have been placed yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="border-b border-zinc-200 text-xs text-zinc-500">
                      <tr>
                        <th className="py-2.5 pr-4 font-medium">Order Number</th>
                        <th className="py-2.5 pr-4 font-medium">Store Name</th>
                        <th className="py-2.5 pr-4 font-medium">Order Date</th>
                        <th className="py-2.5 pr-4 font-medium">Payment</th>
                        <th className="py-2.5 pr-4 font-medium">Order Status</th>
                        <th className="py-2.5 pr-4 text-right font-medium">Total</th>
                        <th className="py-2.5 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {data.orders.map((ord) => {
                        const canCancel =
                          ord.orderStatus !== 'Delivered' &&
                          ord.orderStatus !== 'Out for Delivery' &&
                          ord.orderStatus !== 'Cancelled';
                        return (
                          <tr key={ord._id}>
                            <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-zinc-900 whitespace-nowrap">
                              {ord.orderNumber}
                            </td>
                            <td className="py-3.5 pr-4 text-zinc-700">{ord.storeName}</td>
                            <td className="py-3.5 pr-4 text-xs text-zinc-500 tabular-nums whitespace-nowrap">
                              {new Date(ord.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-3.5 pr-4 text-xs whitespace-nowrap">
                              <span
                                className={
                                  ord.paymentStatus === 'Paid'
                                    ? 'text-emerald-800 font-medium'
                                    : ord.paymentStatus === 'Failed'
                                    ? 'text-red-700 font-medium'
                                    : 'text-zinc-600'
                                }
                              >
                                {ord.paymentStatus} ({ord.paymentMethod})
                              </span>
                            </td>
                            <td className="py-3.5 pr-4 text-xs font-medium text-zinc-900 whitespace-nowrap">
                              {ord.orderStatus}
                            </td>
                            <td className="py-3.5 pr-4 text-right font-mono font-semibold text-zinc-900 tabular-nums whitespace-nowrap">
                              {formatCurrency(ord.totalAmount)}
                            </td>
                            <td className="py-3.5 text-right whitespace-nowrap">
                              {canCancel ? (
                                <button
                                  type="button"
                                  disabled={cancellingId === ord._id}
                                  onClick={() => void handleCancelOrder(ord._id)}
                                  className="px-2.5 py-1 rounded border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                                >
                                  {cancellingId === ord._id ? 'Cancelling...' : 'Cancel Order'}
                                </button>
                              ) : (
                                <span className="text-xs text-zinc-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : tab !== 'profile' && !loading && !data ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center space-y-3">
              <p className="text-base font-semibold text-zinc-900">
                {tab === 'orders' ? 'Could not load your orders' : 'Could not load your dashboard'}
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
    </div>
  );
}
