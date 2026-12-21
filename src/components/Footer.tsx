import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-zinc-950 text-zinc-300 border-t border-zinc-800 mt-14 sm:mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8 lg:gap-10 pb-8 sm:pb-12 border-b border-zinc-800">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1 space-y-3 sm:space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-800 text-white">
                <Leaf className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-xl font-semibold tracking-tight">GreenBasket</span>
            </Link>
            <p className="text-[13px] sm:text-sm text-zinc-400 leading-relaxed max-w-sm lg:max-w-xs">
              Connecting neighborhood growers, creameries, and artisanal markets directly to your
              kitchen table with transparent pricing and same-day doorstep delivery.
            </p>
          </div>

          {/* Marketplace */}
          <div className="col-span-1">
            <h3 className="text-sm font-semibold text-white mb-3 sm:mb-4">Marketplace</h3>
            <ul className="space-y-2 sm:space-y-2.5 text-[13px] sm:text-sm text-zinc-400">
              <li>
                <Link to="/shop" className="hover:text-white transition-colors">
                  Browse Groceries
                </Link>
              </li>
              <li>
                <Link to="/shop?discountedOnly=true" className="hover:text-white transition-colors">
                  Weekly Offers
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-white transition-colors">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-white transition-colors">
                  Saved Wishlist
                </Link>
              </li>
            </ul>
          </div>

          {/* Partner Stores */}
          <div className="col-span-1">
            <h3 className="text-sm font-semibold text-white mb-3 sm:mb-4">Partner Stores</h3>
            <ul className="space-y-2 sm:space-y-2.5 text-[13px] sm:text-sm text-zinc-400">
              <li>
                <Link
                  to="/shop?storeId=store_meadowbrook"
                  className="hover:text-white transition-colors"
                >
                  Meadowbrook Farm
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?storeId=store_valley"
                  className="hover:text-white transition-colors"
                >
                  Valley Creamery
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?storeId=store_harbor"
                  className="hover:text-white transition-colors"
                >
                  Harbor Pantry
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Become a Manager
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div className="col-span-2 lg:col-span-1 pt-6 border-t border-zinc-800/80 lg:pt-0 lg:border-t-0">
            <div className="flex flex-col sm:flex-row lg:flex-col sm:items-center lg:items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-white mb-2.5 sm:mb-3 lg:mb-4">
                  Customer Care
                </h3>
                <ul className="space-y-1.5 sm:space-y-2.5 text-[13px] sm:text-sm text-zinc-400">
                  <li>Daily Delivery: 7:00 AM – 10:00 PM</li>
                  <li>Free delivery on orders $45+</li>
                  <li>
                    Support:{' '}
                    <a
                      href="mailto:support@greenbasket.app"
                      className="text-zinc-300 hover:text-white transition-colors"
                    >
                      support@greenbasket.app
                    </a>
                  </li>
                </ul>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 lg:pt-2">
                <a
                  href="#x-social"
                  onClick={(e) => e.preventDefault()}
                  aria-label="GreenBasket on X"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-white hover:border-zinc-700 transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a
                  href="#instagram"
                  onClick={(e) => e.preventDefault()}
                  aria-label="GreenBasket on Instagram"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-white hover:border-zinc-700 transition-colors"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 stroke-current fill-none"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <rect x="2" y="2" width="20" height="20" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 sm:pt-8 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4 text-xs text-zinc-500 text-center sm:text-left">
          <p>© {new Date().getFullYear()} GreenBasket. All rights reserved.</p>
          <p>Fresh local harvests · Verified secure payments</p>
        </div>
      </div>
    </footer>
  );
}
