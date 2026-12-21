import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Heart, Sprout, Check } from 'lucide-react';
import { motion } from 'motion/react';
import type { ProductRecord } from '../types/index.ts';
import {
  formatCurrency,
  getDiscountPercent,
  getEffectiveUnitPrice,
  getStockLabel,
} from '../lib/pricing.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';

interface ProductCardProps {
  product: ProductRecord;
  showViewDetails?: boolean;
}

export function ProductCard({ product, showViewDetails = true }: ProductCardProps) {
  const { user } = useAuth();
  const { addToCart, isInCart, wishlistIds, toggleWishlist } = useCart();
  const [imgFailed, setImgFailed] = useState(false);

  const effectivePrice = getEffectiveUnitPrice(product);
  const discountPct = getDiscountPercent(product.regularPrice, product.discountedPrice);
  const stockLabel = getStockLabel(product.stock);
  const isSaved = Boolean(user && wishlistIds.includes(product._id));
  const inCart = isInCart(product._id);

  const handleAdd = () => {
    addToCart(product, 1);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className="group rounded-xl border border-zinc-200 bg-white overflow-hidden flex flex-col h-full transition-shadow duration-200 hover:shadow-lg hover:border-emerald-200"
    >
      <div className="relative h-40 sm:h-44 w-full bg-[#F4F1EA] overflow-hidden shrink-0">
        <Link to={`/products/${product._id}`} className="block h-full w-full">
          {!imgFailed && product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50 to-stone-100 text-emerald-900 p-3 text-center">
              <Sprout className="h-7 w-7 mb-1.5 opacity-70" aria-hidden="true" />
              <span className="text-xs font-medium text-zinc-700">{product.name}</span>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={() => void toggleWishlist(product._id)}
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-2.5 right-2.5 h-8 w-8 rounded-lg bg-white/90 backdrop-blur-sm border border-zinc-200/80 flex items-center justify-center text-zinc-700 hover:text-red-600 transition-colors cursor-pointer"
        >
          <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-red-600 text-red-600' : ''}`} />
        </button>

        {discountPct > 0 && (
          <span className="absolute top-2.5 left-2.5 bg-emerald-900 text-white text-[11px] font-semibold px-2 py-0.5 rounded-md tabular-nums pointer-events-none">
            Save {discountPct}%
          </span>
        )}
      </div>

      <div className="p-3.5 flex-1 flex flex-col">
        <p className="text-[11px] text-zinc-500 mb-1 truncate">
          {product.category} · {product.storeName} · {product.unit}
        </p>

        <h3 className="text-sm font-semibold text-zinc-900 leading-snug line-clamp-2 min-h-[2.35rem] mb-1">
          <Link to={`/products/${product._id}`} className="hover:text-emerald-900 transition-colors">
            {product.name}
          </Link>
        </h3>

        <p
          className={`text-[11px] font-medium mb-2.5 ${
            product.stock <= 0
              ? 'text-red-700'
              : product.stock <= 8
              ? 'text-amber-700'
              : 'text-emerald-800'
          }`}
        >
          {stockLabel}
          {product.stock > 0 ? ` · ${product.stock} left` : ''}
        </p>

        <div className="mt-auto pt-2.5 border-t border-zinc-100 space-y-2.5">
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-sm sm:text-base font-semibold text-zinc-900 tabular-nums">
              {formatCurrency(effectivePrice)}
            </span>
            {discountPct > 0 && (
              <span className="font-mono text-xs text-zinc-400 line-through tabular-nums">
                {formatCurrency(product.regularPrice)}
              </span>
            )}
          </div>

          <div className={showViewDetails ? 'grid grid-cols-2 gap-1.5' : 'flex'}>
            {showViewDetails && (
              <Link
                to={`/products/${product._id}`}
                className="text-center px-2 py-1.5 text-[11px] sm:text-xs font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 hover:border-zinc-300 transition-colors whitespace-nowrap"
              >
                View Details
              </Link>
            )}
            <motion.button
              type="button"
              whileTap={inCart ? undefined : { scale: 0.96 }}
              disabled={product.stock <= 0 || inCart}
              onClick={handleAdd}
              aria-label={inCart ? `${product.name} is in cart` : `Add ${product.name} to cart`}
              className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                inCart
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 cursor-default'
                  : product.stock <= 0
                  ? 'bg-zinc-200 text-zinc-500 cursor-not-allowed'
                  : 'bg-emerald-900 text-white hover:bg-emerald-800 cursor-pointer'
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
                  <span>{product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}</span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
