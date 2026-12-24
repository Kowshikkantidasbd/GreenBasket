import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import type { ProductRecord } from '../types/index.ts';
import { apiFetch } from '../lib/api.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductCardSkeleton } from '../components/LoadingSkeletons.tsx';
import { useCart } from '../context/CartContext.tsx';
import { PageActionBar } from '../components/PageActionBar.tsx';

export function WishlistPage() {
  const { wishlistIds } = useCart();
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch<{ products: ProductRecord[] }>('/api/wishlist')
      .then((res) => {
        if (active) setProducts(res.products);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [wishlistIds]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <PageActionBar backLabel="Back to Shop" backTo="/shop" />
      <div className="border-b border-zinc-200 pb-5 sm:pb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-emerald-800 mb-1.5">Saved Favorites</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">My Grocery Wishlist</h1>
        </div>
        <span className="text-sm text-zinc-500 tabular-nums shrink-0">{products.length} saved</span>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 sm:p-14 text-center space-y-4">
          <Heart className="h-11 w-11 text-zinc-400 mx-auto" aria-hidden="true" />
          <h2 className="text-xl font-semibold text-zinc-900">Your wishlist is empty</h2>
          <p className="text-sm text-zinc-500 max-w-md mx-auto">
            Tap the heart icon on any product in the marketplace to save it here for quick reordering.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800"
          >
            <span>Explore Groceries</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
