import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Loader2,
  Shield,
  Leaf,
  X,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { validatePassword } from '../lib/pricing.ts';

export function LoginPage() {
  const { login, googleLogin, claimAdmin, adminClaimed } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const navState = location.state as { from?: string; registeredEmail?: string } | null;
  const redirectTo = navState?.from || '/dashboard';

  const [email, setEmail] = useState(navState?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [showAdminSetup, setShowAdminSetup] = useState(false);
  const [adminName, setAdminName] = useState('Platform Administrator');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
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
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setFormError('');
    try {
      setSubmitting(true);
      const user = await googleLogin({ role: 'customer' });
      if (user) {
        showToast(`Signed in with Google as ${user.name}.`, 'success');
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      const msg = (err as Error).message || 'Google login failed.';
      setFormError(msg);
      showToast(msg, 'error');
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
    <section className="relative min-h-dvh w-full flex flex-col justify-between overflow-hidden px-4 sm:px-6 py-4 sm:py-6">
      {/* Full-bleed Fixed Atmospheric Background (zero bottom bleed or scrollbar gap) */}
      <div className="fixed inset-0 z-0 overflow-hidden bg-[#0B2419]" aria-hidden="true">
        <img
          src="/src/assets/images/hero_fresh_harvest_1797496521078.jpg"
          alt=""
          className="h-full w-full object-cover scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#081C13]/90 via-[#0E2F21]/82 to-[#16402E]/88 backdrop-blur-[4px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(167,243,208,0.18),transparent_52%)]" />
      </div>

      {/* Top Bar: Brand Logo (left) + Frosted Close Button (right, outside the card) */}
      <header className="relative z-20 w-full max-w-6xl mx-auto flex items-center justify-between gap-3 shrink-0">
        <Link
          to="/"
          aria-label="Back to GreenBasket home"
          className="inline-flex items-center gap-2.5 text-white hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 rounded-lg"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-emerald-900 shadow-lg shadow-black/25">
            <Leaf className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-white drop-shadow-sm">
            GreenBasket
          </span>
        </Link>

        <Link
          to="/"
          aria-label="Close sign in and return home"
          title="Close and return home"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/12 hover:bg-white/22 text-white px-3 py-2 text-xs font-semibold backdrop-blur-md shadow-lg shadow-black/15 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
        >
          <span className="hidden sm:inline">Close</span>
          <X className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      {/* Centered Elevated Login Card */}
      <div className="relative z-10 flex-1 flex items-center justify-center py-6 sm:py-8">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[440px] rounded-3xl border border-white/80 bg-white/97 backdrop-blur-xl p-6 sm:p-8 shadow-2xl shadow-black/35 space-y-5"
        >
          {/* Header + Clean Mode Switch */}
          <div className="space-y-4">
            <div className="flex p-1 rounded-xl bg-zinc-100 border border-zinc-200/70">
              <span className="flex-1 text-center py-1.5 rounded-lg bg-white text-emerald-950 text-xs font-semibold shadow-xs">
                Sign In
              </span>
              <Link
                to="/register"
                state={{ from: redirectTo }}
                className="flex-1 text-center py-1.5 rounded-lg text-zinc-600 hover:text-zinc-900 text-xs font-medium transition-colors"
              >
                Create Account
              </Link>
            </div>

            <div>
              <h1 className="font-display text-2xl sm:text-[26px] font-semibold text-zinc-900 leading-tight">
                Sign in to GreenBasket
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                Access your orders, saved basket, or store dashboard.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-xs font-semibold text-zinc-700">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-10 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-60 transition-all shadow-sm cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{submitting ? 'Signing in...' : 'Login'}</span>
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-zinc-200" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-white px-3 text-zinc-500 font-medium">Or continue with</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-zinc-300 bg-white text-sm font-semibold text-zinc-800 hover:bg-zinc-50 hover:border-zinc-400 active:scale-[0.99] transition-all cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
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

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-zinc-600">
            <span>
              New here?{' '}
              <Link
                to="/register"
                state={{ from: redirectTo }}
                className="font-semibold text-emerald-900 hover:underline"
              >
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
        </motion.div>
      </div>

      {/* Subtle Bottom Spacer / Caption */}
      <footer className="relative z-10 w-full text-center text-[11px] text-emerald-100/75 shrink-0">
        Fresh neighborhood groceries · Secure checkout &amp; live delivery tracking
      </footer>

      {/* First-Run Admin Setup Modal */}
      {!adminClaimed && showAdminSetup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="First-Run Admin Setup"
          className="fixed inset-0 z-30 flex items-center justify-center bg-zinc-950/65 backdrop-blur-sm px-4"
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
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-500 leading-relaxed">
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
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-emerald-700"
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
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-emerald-700"
                />
              </div>
              <div>
                <label htmlFor="admin-claim-pass" className="block text-xs font-medium text-zinc-700 mb-1">
                  Admin Password (6+ chars, upper &amp; lowercase)
                </label>
                <div className="relative">
                  <input
                    id="admin-claim-pass"
                    type={showAdminPassword ? 'text' : 'password'}
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3 pr-10 py-2 text-sm focus:outline-none focus:border-emerald-700"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword((v) => !v)}
                    aria-label={showAdminPassword ? 'Hide admin password' : 'Show admin password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                  >
                    {showAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={claimingAdmin}
                className="w-full py-2.5 rounded-xl bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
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
