/**
 * Payment Result Page (`/success`, `/fail`, `/cancel`)
 *
 * Performs a read-only lookup against `/api/payments/callback` to display the
 * server-verified order number, transaction ID, payment status, and timestamp.
 * Clears the local cart once a COD or Paid Stripe order is confirmed.
 */

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, AlertTriangle, ArrowRight, RotateCcw } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import { useCart } from '../context/CartContext.tsx';
import { PageActionBar } from '../components/PageActionBar.tsx';
import type { OrderRecord, TransactionRecord } from '../types/index.ts';

interface PaymentResultPageProps {
  mode: 'success' | 'fail' | 'cancel';
}

export function PaymentResultPage({ mode }: PaymentResultPageProps) {
  const [searchParams] = useSearchParams();
  const { clearCart } = useCart();
  const tranId = searchParams.get('tran_id') || '';
  const orderNum = searchParams.get('order') || '';
  const methodParam = searchParams.get('method') || '';
  const reasonParam = searchParams.get('reason') || '';

  const [verified, setVerified] = useState(false);
  const [transaction, setTransaction] = useState<TransactionRecord | null>(null);
  const [order, setOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (!tranId) {
      setVerified(true);
      return;
    }
    let active = true;
    void apiFetch<{ transaction: TransactionRecord; order: OrderRecord | null }>(
      '/api/payments/callback',
      {
        method: 'POST',
        body: JSON.stringify({ transactionId: tranId }),
      }
    )
      .then((res) => {
        if (!active) return;
        setTransaction(res.transaction);
        setOrder(res.order);
        if (
          res.transaction?.paymentStatus === 'Paid' ||
          (mode === 'success' && res.order?.paymentMethod === 'COD')
        ) {
          clearCart();
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setVerified(true);
      });
    return () => {
      active = false;
    };
  }, [tranId, mode, clearCart]);

  const isCodOrder = order?.paymentMethod === 'COD' || methodParam === 'COD';
  const effectiveStatus = transaction?.paymentStatus;
  const isSuccess =
    mode === 'success' &&
    (!effectiveStatus || effectiveStatus === 'Paid' || isCodOrder);
  const isFail = mode === 'fail' || effectiveStatus === 'Failed';

  const statusText = !verified
    ? 'Verifying with server...'
    : effectiveStatus === 'Unpaid' && isCodOrder
    ? 'Unpaid (Pay on Delivery)'
    : effectiveStatus
    ? effectiveStatus
    : isSuccess
    ? isCodOrder
      ? 'Unpaid (Pay on Delivery)'
      : 'Confirmed'
    : isFail
    ? 'Failed'
    : 'Cancelled';

  const paidTimestamp = transaction?.paidAt || order?.paidAt;

  return (
    <div className="max-w-xl mx-auto px-4 py-6 sm:py-10">
      <PageActionBar backLabel="Back to Home" backTo="/" showCart={false} className="mb-4" />
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-10 text-center space-y-5">
        {isSuccess ? (
          <CheckCircle2 className="h-12 w-12 text-emerald-700 mx-auto" aria-hidden="true" />
        ) : isFail ? (
          <XCircle className="h-12 w-12 text-red-600 mx-auto" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-12 w-12 text-amber-600 mx-auto" aria-hidden="true" />
        )}

        <div>
          <p className="text-xs font-medium text-zinc-500 mb-1">
            {isSuccess
              ? isCodOrder && effectiveStatus !== 'Paid'
                ? 'Order Placed Successfully'
                : 'Payment & Order Confirmed'
              : isFail
              ? 'Payment Failed'
              : 'Payment Cancelled'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">
            {isSuccess
              ? 'Thank you for your GreenBasket order'
              : isFail
              ? 'Your payment could not be completed'
              : 'Your payment session was cancelled'}
          </h1>
          {!isSuccess && (
            <p className="mt-2 text-sm text-zinc-600">
              {reasonParam === 'verification_error'
                ? 'We could not confirm this transaction with the payment gateway. Please retry checkout or check your dashboard.'
                : isFail
                ? 'No charge was confirmed. Your order status has been recorded as cancelled—you can retry payment anytime.'
                : 'You cancelled the payment window. Your basket items are still saved so you can try again.'}
            </p>
          )}
        </div>

        <div className="rounded-xl bg-[#FAF9F6] border border-zinc-200 p-4 text-left space-y-2 text-sm">
          <div className="flex justify-between gap-2">
            <span className="text-zinc-500">Order Number</span>
            <span className="font-mono font-semibold text-zinc-900">
              {order?.orderNumber || orderNum || 'Pending'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-zinc-500">Transaction ID</span>
            <span className="font-mono font-semibold text-zinc-900 break-all text-right">
              {tranId || 'N/A'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-zinc-500">Payment Status</span>
            <span
              className={`font-semibold ${
                effectiveStatus === 'Paid'
                  ? 'text-emerald-800'
                  : effectiveStatus === 'Failed'
                  ? 'text-red-700'
                  : effectiveStatus === 'Cancelled'
                  ? 'text-amber-700'
                  : 'text-zinc-800'
              }`}
            >
              {statusText}
            </span>
          </div>
          {paidTimestamp && (
            <div className="flex justify-between gap-2">
              <span className="text-zinc-500">Paid At</span>
              <span className="font-mono text-xs text-zinc-700 tabular-nums">
                {new Date(paidTimestamp).toLocaleString()}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          {isSuccess ? (
            <>
              <Link
                to="/dashboard"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800"
              >
                <span>Track in My Orders</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/shop"
                className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 rounded-lg border border-zinc-300 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
              >
                Continue Shopping
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/checkout"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Retry Checkout</span>
              </Link>
              <Link
                to="/dashboard"
                className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 rounded-lg border border-zinc-300 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
              >
                Return to Dashboard
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
