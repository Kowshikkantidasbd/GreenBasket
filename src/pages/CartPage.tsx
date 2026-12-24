import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';
import { formatCurrency, FREE_DELIVERY_THRESHOLD } from '../lib/pricing.ts';
import { PageActionBar } from '../components/PageActionBar.tsx';

export function CartPage() {
  const { items, totals, updateQuantity, removeFromCart } = useCart();

  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - totals.subtotal);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <PageActionBar backLabel="Back to Shop" backTo="/shop" showCart={false} />
      <div className="border-b border-zinc-200 pb-5 sm:pb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-emerald-800 mb-1.5">My Cart</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">
            Your Grocery Basket
          </h1>
        </div>
        <span className="text-sm text-zinc-500 tabular-nums shrink-0">
          {totals.totalQuantity} {totals.totalQuantity === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 sm:p-14 text-center space-y-4">
          <ShoppingBag className="h-11 w-11 text-zinc-400 mx-auto" aria-hidden="true" />
          <h2 className="text-xl font-semibold text-zinc-900">Your shopping cart is empty</h2>
          <p className="text-sm text-zinc-500 max-w-md mx-auto">
            Browse fresh produce, farmstead dairy, and pantry staples from local partner stores.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800"
          >
            <span>Browse Groceries</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item.productId}
                className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-20 w-24 rounded-lg object-cover bg-[#F4F1EA] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500 truncate">
                      {item.storeName} · {item.unit}
                    </p>
                    <Link
                      to={`/products/${item.productId}`}
                      className="text-base font-semibold text-zinc-900 hover:text-emerald-900 block truncate"
                    >
                      {item.name}
                    </Link>
                    <p className="font-mono text-sm text-zinc-700 mt-1 tabular-nums">
                      {formatCurrency(item.unitPrice)} each
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-[#FAF9F6]">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.name}`}
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="h-9 w-9 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-9 text-center font-mono text-sm font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.name}`}
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="h-9 w-9 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <span className="font-mono text-base font-semibold text-zinc-900 w-20 text-right tabular-nums">
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </span>

                  <button
                    type="button"
                    aria-label={`Remove ${item.name} from cart`}
                    onClick={() => removeFromCart(item.productId)}
                    className="h-9 w-9 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-red-600 hover:border-red-200 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold text-zinc-900">Order Summary</h2>

            <div className="space-y-2.5 text-sm border-b border-zinc-100 pb-4">
              <div className="flex justify-between text-zinc-600">
                <span>Total Items</span>
                <span className="font-mono font-medium text-zinc-900 tabular-nums">
                  {totals.totalQuantity}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-mono font-medium text-zinc-900 tabular-nums">
                  {formatCurrency(totals.subtotal)}
                </span>
              </div>
              {totals.productSavings > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>Offer Savings</span>
                  <span className="font-mono font-medium tabular-nums">
                    −{formatCurrency(totals.productSavings)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Estimated Delivery</span>
                <span className="font-mono font-medium text-zinc-900 tabular-nums">
                  {totals.deliveryCharge === 0 ? 'Free' : formatCurrency(totals.deliveryCharge)}
                </span>
              </div>
            </div>

            {remainingForFreeDelivery > 0 ? (
              <p className="text-xs text-zinc-500">
                Add{' '}
                <span className="font-mono font-semibold text-zinc-800">
                  {formatCurrency(remainingForFreeDelivery)}
                </span>{' '}
                more for free neighborhood delivery.
              </p>
            ) : (
              <p className="text-xs font-medium text-emerald-800">
                Your basket qualifies for free neighborhood delivery.
              </p>
            )}

            <div className="flex justify-between items-baseline">
              <span className="text-sm font-semibold text-zinc-900">Estimated Total</span>
              <span className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                {formatCurrency(totals.finalPayable)}
              </span>
            </div>

            <Link
              to="/checkout"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
