import { Link } from 'react-router-dom';
import { Home, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export function NotFoundPage() {
  const { user } = useAuth();

  return (
    <div className="max-w-xl mx-auto px-4 py-16 sm:py-20 text-center space-y-6">
      <p className="font-mono text-sm font-semibold text-emerald-800">404 · Page Not Found</p>
      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-zinc-900">
        We couldn&apos;t find that aisle.
      </h1>
      <p className="text-sm text-zinc-600 leading-relaxed">
        The link you followed may have moved or is no longer available. Head back to the marketplace
        homepage or explore fresh groceries in our shop.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800"
        >
          <Home className="h-4 w-4" />
          <span>Back to Home</span>
        </Link>
        <Link
          to={user ? '/dashboard' : '/shop'}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-zinc-300 bg-white text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>{user ? 'Go to Dashboard' : 'Browse Shop'}</span>
        </Link>
      </div>
    </div>
  );
}
