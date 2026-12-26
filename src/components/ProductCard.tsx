import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ShoppingBag, Heart, Sprout, Check } from 'lucide-react';
import type { ProductRecord } from '../types/index.ts';
import {
  formatCurrency,
  getDiscountPercent,
  getEffectiveUnitPrice,
  getStockLabel,
} from '../lib/pricing.ts';
import { prefetchApi } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';

interface ProductCardProps {
  product: ProductRecord;
  showViewDetails?: boolean;
  variant?: 'default' | 'offer';
}

export function ProductCard({
  product,
  showViewDetails = true,
  variant = 'default',
}: ProductCardProps) {
  const { user } = useAuth();
  const { addToCart, isInCart, wishlistIds, toggleWishlist } = useCart();
  const [imgFailed, setImgFailed] = useState(false);

  const effectivePrice = getEffectiveUnitPrice(product);
  const discountPct = getDiscountPercent(product.regularPrice, product.discountedPrice);
  const savingsAmount =
    discountPct > 0 ? Math.max(0, product.regularPrice - effectivePrice) : 0;
  const stockLabel = getStockLabel(product.stock);
  const isSaved = Boolean(user && wishlistIds.includes(product._id));
  const inCart = isInCart(product._id);
  const isOffer = variant === 'offer';

  const handleAdd = () => {
    addToCart(product, 1);
  };

  const handlePrefetch = () => {
    prefetchApi(`/api/products/${product._id}`);
  };

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      onMouseEnter={handlePrefetch}
      onFocus={handlePrefetch}
      className="group rounded-2xl border border-zinc-200/90 bg-white overflow-hidden flex flex-col h-full shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-shadow duration-200 sm:hover:shadow-lg sm:hover:shadow-emerald-950/8 sm:hover:border-emerald-300/90"
    >
      <div className="relative h-32 sm:h-44 w-full bg-[#F4F1EA] overflow-hidden shrink-0">
        <Link
          to={`/products/${product._id}`}
          aria-label={`View details for ${product.name}`}
          className="block h-full w-full"
        >
          {!imgFailed && product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover sm:transition-transform sm:duration-500 sm:ease-out sm:group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50 to-stone-100 text-emerald-900 p-3 text-center">
              <Sprout className="h-6 w-6 mb-1 opacity-70" aria-hidden="true" />
              <span className="text-[11px] font-medium text-zinc-700 line-clamp-2">
                {product.name}
              </span>
            </div>
          )}
        </Link>

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-zinc-950/15 to-transparent"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={() => void toggleWishlist(product._id)}
          aria-label={
            isSaved
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          className={`absolute top-2.5 right-2.5 h-8 w-8 rounded-xl border flex items-center justify-center shadow-sm backdrop-blur-xs transition-all cursor-pointer ${
            isSaved
              ? 'bg-red-50/95 border-red-200 text-red-600'
              : 'bg-white/95 border-zinc-200/80 text-zinc-600 hover:text-red-600 hover:border-red-200 hover:bg-white'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-red-600 text-red-600' : ''}`} />
        </button>

        {discountPct > 0 && (
          <span className="absolute top-2.5 left-2.5 bg-emerald-900 text-white text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-lg tabular-nums shadow-sm pointer-events-none">
            {isOffer ? `${discountPct}% Off` : `-${discountPct}%`}
          </span>
        )}
      </div>

      <div className="p-3 sm:p-4 flex-1 flex flex-col">
        <p className="text-[10.5px] sm:text-[11px] font-medium text-zinc-500 mb-1 truncate">
          {!isOffer && <span className="hidden sm:inline">{product.category} · </span>}
          <span>{product.storeName}</span>
          <span className="hidden sm:inline"> · {product.unit}</span>
        </p>

        <h3 className="text-[13px] sm:text-[14.5px] font-semibold text-zinc-900 leading-snug line-clamp-2 min-h-[2.25rem] sm:min-h-[2.5rem] mb-1.5">
          <Link
            to={`/products/${product._id}`}
            className="hover:text-emerald-900 transition-colors"
          >
            {product.name}
          </Link>
        </h3>

        <div className="flex items-center gap-1.5 mb-2.5">
          <span
            className={`h-1.5 w-1.5 rounded-full shrink-0 ${
              product.stock <= 0
                ? 'bg-red-500'
                : product.stock <= 8
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
            aria-hidden="true"
          />
          <p
            className={`text-[10.5px] sm:text-[11px] font-medium truncate ${
              product.stock <= 0
                ? 'text-red-700'
                : product.stock <= 8
                ? 'text-amber-700'
                : 'text-emerald-800'
            }`}
          >
            {stockLabel}
            {product.stock > 0 ? (
              <span className="hidden sm:inline text-zinc-500 font-normal">
                {' '}
                · {product.stock} left
              </span>
            ) : null}
          </p>
        </div>

        <div className="mt-auto pt-2.5 border-t border-zinc-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span
                className={`font-mono text-[14px] sm:text-base font-bold tabular-nums ${
                  isOffer ? 'text-emerald-900' : 'text-zinc-900'
                }`}
              >
                {formatCurrency(effectivePrice)}
              </span>
              {discountPct > 0 && (
                <span className="font-mono text-[10.5px] sm:text-xs text-zinc-400 line-through tabular-nums">
                  {formatCurrency(product.regularPrice)}
                </span>
              )}
            </div>
            {savingsAmount > 0 && (
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-mono text-[10px] font-semibold tabular-nums shrink-0">
                Save {formatCurrency(savingsAmount)}
              </span>
            )}
          </div>

          <div className={showViewDetails ? 'grid grid-cols-2 gap-1.5 sm:gap-2' : 'flex'}>
            {showViewDetails && (
              <Link
                to={`/products/${product._id}`}
                className="inline-flex items-center justify-center px-2 sm:px-2.5 py-2 text-[11px] sm:text-xs font-medium text-zinc-700 bg-[#FAF9F6] border border-zinc-200 rounded-xl hover:bg-white hover:border-zinc-300 hover:text-zinc-900 transition-colors whitespace-nowrap"
              >
                {isOffer ? (
                  'Shop Now'
                ) : (
                  <>
                    <span className="sm:hidden">Details</span>
                    <span className="hidden sm:inline">View Details</span>
                  </>
                )}
              </Link>
            )}
            <motion.button
              type="button"
              whileHover={product.stock > 0 && !inCart ? { scale: 1.02 } : undefined}
              whileTap={product.stock > 0 && !inCart ? { scale: 0.98 } : undefined}
              disabled={product.stock <= 0 || inCart}
              onClick={handleAdd}
              aria-label={
                inCart
                  ? `${product.name} is in cart`
                  : `Add ${product.name} to cart`
              }
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-2 text-[11px] sm:text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
                inCart
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 cursor-default'
                  : product.stock <= 0
                  ? 'bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed'
                  : 'bg-emerald-900 text-white hover:bg-emerald-800 shadow-xs cursor-pointer'
              }`}
            >
              {inCart ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>In Cart</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">{product.stock > 0 ? 'Add' : 'Out'}</span>
                  <span className="hidden sm:inline">
                    {product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                  </span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
