import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBasket,
  Leaf,
  ChevronDown,
  LogOut,
  LayoutDashboard,
  Heart,
  Menu,
  X,
  UserCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { NotificationCenter } from './NotificationCenter.tsx';

export function Navbar() {
  const { user, logout } = useAuth();
  const { totals } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.photoUrl]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    void logout();
    navigate('/', { replace: true });
    showToast('You have been logged out.', 'info');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors hover:text-zinc-900 ${
      isActive ? 'text-emerald-900 underline underline-offset-8 decoration-2' : 'text-zinc-600'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6] border-b border-zinc-200/90">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
        {/* Zone 1: Brand Mark */}
        <Link
          to="/"
          className="flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-800 rounded"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-900 text-white">
            <Leaf className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-zinc-900">
            GreenBasket
          </span>
        </Link>

        {/* Zone 2: Navigation Links + Cart moved left of Login/Register */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-4 lg:gap-7">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            Shop
          </NavLink>
          {user && (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                {user.role === 'admin'
                  ? 'Admin Panel'
                  : user.role === 'manager'
                  ? 'Manager Panel'
                  : 'Dashboard'}
              </NavLink>
              <NavLink to="/wishlist" className={navLinkClass}>
                Wishlist
              </NavLink>
            </>
          )}
          <Link
            to="/cart"
            aria-label={`Shopping cart with ${totals.totalQuantity} items`}
            className="relative inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 text-sm font-medium text-zinc-800 bg-white border border-zinc-200 rounded-lg hover:border-zinc-300 transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBasket className="h-4 w-4 text-emerald-900" aria-hidden="true" />
            <span className="hidden lg:inline">Cart</span>
            <span
              data-testid="navbar-cart-count"
              className="font-mono text-xs font-semibold tabular-nums text-emerald-900"
            >
              ({totals.totalQuantity})
            </span>
          </Link>
        </nav>

        {/* Zone 3: Right Auth Actions (Login & Register) or Profile Dropdown + Mobile Controls */}
        <div className="flex items-center gap-2 lg:gap-2.5 shrink-0">
          {/* Mobile Cart Shortcut */}
          <Link
            to="/cart"
            aria-label={`Mobile shopping cart with ${totals.totalQuantity} items`}
            className="md:hidden relative inline-flex items-center gap-1.5 px-2.5 py-2 text-sm font-medium text-zinc-800 bg-white border border-zinc-200 rounded-lg hover:border-zinc-300 transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBasket className="h-4 w-4 text-emerald-900" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold tabular-nums text-emerald-900">
              ({totals.totalQuantity})
            </span>
          </Link>

          {/* Mobile Notifications Bell */}
          <div className="md:hidden">
            <NotificationCenter />
          </div>

          {/* Desktop Notifications Bell (left of account menu when logged in) */}
          {user && (
            <div className="hidden md:block">
              <NotificationCenter />
            </div>
          )}

          {user ? (
            <div className="relative hidden md:block" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1.5 lg:gap-2 px-2.5 lg:px-3 py-1.5 rounded-lg bg-emerald-900 text-white text-xs font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user.photoUrl && !avatarError ? (
                  <img
                    src={user.photoUrl}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="h-6 w-6 rounded-md object-cover bg-white shrink-0"
                  />
                ) : (
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-800 text-[11px] font-semibold uppercase shrink-0">
                    {user.name
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part) => part[0]?.toUpperCase() || '')
                      .join('') || 'GB'}
                  </span>
                )}
                <span className="max-w-[80px] lg:max-w-[120px] truncate">{user.name}</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
              </button>

              {dropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-zinc-200 bg-white shadow-lg py-2 z-50"
                >
                  <div className="px-4 py-2 border-b border-zinc-100">
                    <p className="text-sm font-semibold text-zinc-900 truncate">{user.name}</p>
                    <p className="text-xs text-zinc-500 capitalize">
                      {user.role === 'manager'
                        ? `Store Manager · ${user.storeName || 'Partner Store'}`
                        : user.role === 'admin'
                        ? 'Platform Administrator'
                        : 'Customer Account'}
                    </p>
                  </div>
                  <Link
                    to="/dashboard"
                    role="menuitem"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
                  >
                    <LayoutDashboard className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                    <span>Dashboard</span>
                  </Link>
                  <Link
                    to="/dashboard?tab=profile"
                    role="menuitem"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
                  >
                    <UserCircle className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                    <span>Profile</span>
                  </Link>
                  <Link
                    to="/wishlist"
                    role="menuitem"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
                  >
                    <Heart className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                    <span>Saved Wishlist</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-700 hover:bg-red-50 text-left cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <NotificationCenter />
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-emerald-900 text-emerald-900 bg-emerald-50'
                      : 'border-zinc-200 text-zinc-800 bg-white hover:border-zinc-300'
                  }`
                }
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className={({ isActive }) =>
                  `px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? 'bg-emerald-950' : 'bg-emerald-900 hover:bg-emerald-800'
                  }`
                }
              >
                Register
              </NavLink>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-lg border border-zinc-200 bg-white text-zinc-700 shrink-0"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-4 space-y-2">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-800 hover:bg-zinc-50"
          >
            Home
          </Link>
          <Link
            to="/shop"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-800 hover:bg-zinc-50"
          >
            Shop
          </Link>
          {user ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-800 hover:bg-zinc-50"
              >
                Dashboard ({user.role})
              </Link>
              <Link
                to="/dashboard?tab=profile"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-800 hover:bg-zinc-50"
              >
                Profile
              </Link>
              <Link
                to="/wishlist"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-800 hover:bg-zinc-50"
              >
                Wishlist
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50"
              >
                Logout
              </button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center px-4 py-2.5 rounded-lg border border-zinc-200 text-sm font-medium text-zinc-800"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center px-4 py-2.5 rounded-lg bg-emerald-900 text-sm font-medium text-white"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
