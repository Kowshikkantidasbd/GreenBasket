import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingBasket } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';

interface PageActionBarProps {
  backLabel?: string;
  backTo?: string;
  onBackClick?: () => void;
  showCart?: boolean;
  rightSlot?: React.ReactNode;
  className?: string;
}

export function PageActionBar({
  backLabel = 'Back',
  backTo,
  onBackClick,
  showCart = true,
  rightSlot,
  className = '',
}: PageActionBarProps) {
  const navigate = useNavigate();
  const { totals } = useCart();

  const handleBack = () => {
    if (onBackClick) {
      onBackClick();
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(backTo || '/');
    }
  };

  return (
    <div className={`flex items-center justify-between gap-2.5 ${className}`.trim()}>
      {backTo && !onBackClick ? (
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 hover:border-zinc-300 text-zinc-800 px-3 py-1.5 text-xs sm:text-sm font-semibold shadow-xs transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-900 shrink-0" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
      ) : (
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 hover:border-zinc-300 text-zinc-800 px-3 py-1.5 text-xs sm:text-sm font-semibold shadow-xs transition-colors whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-900 shrink-0" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>
      )}

      <div className="flex items-center gap-2 shrink-0">
        {rightSlot}
        {showCart && (
          <Link
            to="/cart"
            aria-label={`View cart (${totals.totalQuantity} items)`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 hover:border-emerald-300 text-emerald-950 px-3 py-1.5 text-xs sm:text-sm font-semibold shadow-xs transition-colors whitespace-nowrap"
          >
            <ShoppingBasket className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-900 shrink-0" aria-hidden="true" />
            <span>Cart</span>
            <span className="font-mono text-xs tabular-nums text-emerald-900">
              ({totals.totalQuantity})
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}
