import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, Shield, UserCheck, Store, Leaf, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { validatePassword } from '../lib/pricing.ts';

export function LoginPage() {
  const { login, demoLogin, googleLogin, claimAdmin, adminClaimed } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [showAdminSetup, setShowAdminSetup] = useState(false);
  const [adminName, setAdminName] = useState('Platform Administrator');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [claimingAdmin, setClaimingAdmin] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      setSubmitting(true);
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = (err as Error).message || 'Invalid email or password.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (role: 'customer' | 'manager') => {
    try {
      setSubmitting(true);
      const user = await demoLogin(role);
      showToast(`Signed in as ${user.name} (${role}).`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      showToast((err as Error).message || 'Demo login failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setSubmitting(true);
      const user = await googleLogin({ role: 'customer' });
      if (user) {
        showToast(`Signed in with Google as ${user.name}.`, 'success');
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      showToast((err as Error).message || 'Google login failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validatePassword(adminPassword);
    if (!check.valid) {
      showToast(check.errors[0], 'error');
      return;
    }
    try {
      setClaimingAdmin(true);
      const admin = await claimAdmin({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
      });
      showToast(`Admin account configured for ${admin.email}.`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showToast((err as Error).message || 'Could not set up admin account.', 'error');
    } finally {
      setClaimingAdmin(false);
    }
  };

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center px-4 py-6 sm:py-8 overflow-hidden no-scrollbar">
      {/* Atmospheric Market Background */}
      <img
        src="/src/assets/images/hero_fresh_harvest_1797496521078.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover scale-105"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#0B2419]/88 via-[#123828]/80 to-[#184331]/85 backdrop-blur-[3px]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(167,243,208,0.16),transparent_55%)]"
        aria-hidden="true"
      />

      {/* Clean Brand Logo (stacked above card on mobile/tablet, top-left on desktop) */}
      <div className="relative z-20 w-full max-w-md mb-4 lg:mb-0 lg:static lg:w-auto">
        <Link
          to="/"
          aria-label="Back to GreenBasket home"
          className="lg:absolute lg:top-7 lg:left-7 inline-flex items-center gap-2.5 text-white hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 rounded-md"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-emerald-900 shadow-lg shadow-black/20">
            <Leaf className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-white drop-shadow-sm">
            GreenBasket
          </span>
        </Link>
      </div>

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/60 bg-white/95 backdrop-blur-md p-5 sm:p-6 space-y-3.5 shadow-2xl">
        {/* Card Close Button */}
        <Link
          to="/"
          aria-label="Close sign in and return home"
          title="Close"
          className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-800"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </Link>

        <div className="pr-8">
          <p className="text-[11px] font-medium text-emerald-800 mb-0.5">Welcome Back</p>
          <h1 className="font-display text-2xl font-semibold text-zinc-900 leading-tight">
            Sign in to GreenBasket
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Access your orders, store catalog, or marketplace dashboard.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-zinc-700 mb-1">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-password" className="block text-xs font-medium text-zinc-700">
                Password
              </label>
              <Link to="/forgot-password" className="text-xs font-medium text-emerald-900 hover:underline">
                Forgot Password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-emerald-800"
            />
          </div>

          {formError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Login</span>
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-zinc-200" />
          </div>
          <div className="relative flex justify-center text-[11px]">
            <span className="bg-white px-2.5 text-zinc-500">Or continue with</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-800 hover:bg-zinc-50 transition-colors cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        {/* Quick Demo Access */}
        <div className="pt-2 border-t border-zinc-100 space-y-1.5">
          <p className="text-[11px] font-medium text-zinc-500">Quick Preview Access</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleDemo('customer')}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-[#FAF9F6] text-xs font-medium text-zinc-800 hover:border-emerald-700 cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5 text-emerald-800" />
              <span>Demo Customer</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDemo('manager')}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-[#FAF9F6] text-xs font-medium text-zinc-800 hover:border-emerald-700 cursor-pointer"
            >
              <Store className="h-3.5 w-3.5 text-emerald-800" />
              <span>Demo Store Manager</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs text-zinc-600">
          <span>
            New here?{' '}
            <Link to="/register" state={{ from: redirectTo }} className="font-semibold text-emerald-900 hover:underline">
              Create an account
            </Link>
          </span>
          {!adminClaimed && (
            <button
              type="button"
              onClick={() => setShowAdminSetup(true)}
              className="inline-flex items-center gap-1 font-medium text-zinc-500 hover:text-emerald-900 cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Admin Setup</span>
            </button>
          )}
        </div>
      </div>

      {/* First-Run Admin Setup Modal so Login stays strictly one screen */}
      {!adminClaimed && showAdminSetup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="First-Run Admin Setup"
          className="fixed inset-0 z-30 flex items-center justify-center bg-zinc-950/60 backdrop-blur-sm px-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-emerald-900" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-zinc-900">First-Run Admin Setup</h2>
              </div>
              <button
                type="button"
                aria-label="Close admin setup"
                onClick={() => setShowAdminSetup(false)}
                className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-500">
              Configure the platform administrator account once to access the Admin Dashboard.
            </p>
            <form onSubmit={handleClaimAdmin} className="space-y-3">
              <div>
                <label htmlFor="admin-claim-name" className="block text-xs font-medium text-zinc-700 mb-1">
                  Admin Name
                </label>
                <input
                  id="admin-claim-name"
                  type="text"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="admin-claim-email" className="block text-xs font-medium text-zinc-700 mb-1">
                  Admin Email
                </label>
                <input
                  id="admin-claim-email"
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@greenbasket.app"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="admin-claim-pass" className="block text-xs font-medium text-zinc-700 mb-1">
                  Admin Password (6+ chars, upper & lowercase)
                </label>
                <input
                  id="admin-claim-pass"
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={claimingAdmin}
                className="w-full py-2.5 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
              >
                {claimingAdmin ? 'Saving Admin...' : 'Claim Admin Account'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
