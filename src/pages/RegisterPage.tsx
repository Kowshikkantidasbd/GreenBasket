import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Loader2,
  X,
  Leaf,
  Mail,
  Lock,
  User,
  Image as ImageIcon,
  Store,
  Eye,
  EyeOff,
  CheckCircle2,
  ShoppingBag,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { validatePassword } from '../lib/pricing.ts';

export function RegisterPage() {
  const { register, googleLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'customer' | 'manager'>('customer');
  const [storeName, setStoreName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);

  const hasMinLen = password.length >= 6;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: string[] = [];
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhoto = photoUrl.trim();
    const cleanStore = storeName.trim();

    if (cleanName.length < 2) {
      errs.push('Full name must be at least 2 characters.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.push('Please enter a valid email address.');
    }
    if (cleanPhoto) {
      try {
        const parsed = new URL(cleanPhoto);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          errs.push('Photo URL must start with http:// or https://.');
        }
      } catch {
        errs.push('Photo URL must be a valid web link (e.g. https://...).');
      }
    }
    if (role === 'manager' && cleanStore.length < 2) {
      errs.push('Please enter your Store Name (at least 2 characters).');
    }

    const check = validatePassword(password);
    if (!check.valid) {
      setPasswordErrors(check.errors);
    } else {
      setPasswordErrors([]);
    }

    if (errs.length > 0 || !check.valid) {
      setFormErrors(errs);
      showToast(errs[0] || check.errors[0] || 'Please fix the highlighted fields.', 'error');
      return;
    }

    setPasswordErrors([]);
    setFormErrors([]);

    try {
      setSubmitting(true);
      const user = await register({
        name: cleanName,
        email: cleanEmail,
        photoUrl: cleanPhoto,
        password,
        role,
        storeName: role === 'manager' ? cleanStore : undefined,
        autoSignIn: false,
      });
      showToast(`Account created for ${user.name}! Please log in to continue.`, 'success');
      navigate('/login', { replace: true, state: { registeredEmail: cleanEmail } });
    } catch (err) {
      const msg = (err as Error).message || 'Registration failed.';
      setFormErrors([msg]);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleRegister = async () => {
    setFormErrors([]);
    try {
      setSubmitting(true);
      const user = await googleLogin({ role, mode: 'register' });
      if (user) {
        showToast(`Signed in with Google as ${user.name}.`, 'success');
        navigate('/dashboard');
      }
    } catch (err) {
      const msg = (err as Error).message || 'Google sign-in failed.';
      setFormErrors([msg]);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const validPhotoPreview =
    photoUrl.trim().startsWith('http://') || photoUrl.trim().startsWith('https://');

  return (
    <section className="relative min-h-dvh w-full flex flex-col justify-between overflow-hidden px-4 sm:px-6 py-3 sm:py-3.5">
      {/* Full-bleed Fixed Atmospheric Background (zero bottom bleed or scrollbar gap) */}
      <div className="fixed inset-0 z-0 overflow-hidden bg-[#0B2419]" aria-hidden="true">
        <img
          src="/src/assets/images/hero_dairy_bakery_1797496520812.jpg"
          alt=""
          className="h-full w-full object-cover scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#081C13]/90 via-[#0E2F21]/82 to-[#16402E]/88 backdrop-blur-[4px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(167,243,208,0.18),transparent_52%)]" />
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
          aria-label="Close registration and return home"
          title="Close and return home"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/12 hover:bg-white/22 text-white px-3 py-2 text-xs font-semibold backdrop-blur-md shadow-lg shadow-black/15 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
        >
          <span className="hidden sm:inline">Close</span>
          <X className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      {/* Centered Elevated Registration Card */}
      <div className="relative z-10 flex-1 flex items-center justify-center py-2.5 sm:py-3">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[510px] rounded-3xl border border-white/80 bg-white/97 backdrop-blur-xl p-5 sm:p-6 shadow-2xl shadow-black/35 space-y-3"
        >
          <div>
            <h1 className="font-display text-2xl sm:text-[26px] font-semibold text-zinc-900 leading-tight">
              Join GreenBasket
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
              Start shopping fresh groceries or manage your neighborhood store.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
            {/* Role Selector Cards */}
            <div>
              <span className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Select Account Role
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRole('customer')}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                    role === 'customer'
                      ? 'border-emerald-700 bg-emerald-50/80 text-emerald-950 ring-2 ring-emerald-700/15'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                  }`}
                >
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-lg shrink-0 ${
                      role === 'customer' ? 'bg-emerald-900 text-white' : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-tight">Normal User</p>
                    <p className="text-[10.5px] text-zinc-500 truncate">Customer</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('manager')}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                    role === 'manager'
                      ? 'border-emerald-700 bg-emerald-50/80 text-emerald-950 ring-2 ring-emerald-700/15'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                  }`}
                >
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-lg shrink-0 ${
                      role === 'manager' ? 'bg-emerald-900 text-white' : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-tight">Store Manager</p>
                    <p className="text-[10.5px] text-zinc-500 truncate">Sell &amp; Manage</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Name + Email side-by-side on sm+ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (formErrors.length > 0) setFormErrors([]);
                    }}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formErrors.length > 0) setFormErrors([]);
                    }}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 transition-all"
                  />
                </div>
              </div>
            </div>

            {role === 'manager' && (
              <div>
                <label htmlFor="reg-store-name" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Store Name
                </label>
                <div className="relative">
                  <Store
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-store-name"
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => {
                      setStoreName(e.target.value);
                      if (formErrors.length > 0) setFormErrors([]);
                    }}
                    placeholder="Oakwood Organic Grocer"
                    className="w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 transition-all"
                  />
                </div>
              </div>
            )}

            {/* Photo URL with compact live avatar preview */}
            <div>
              <label htmlFor="reg-photo" className="block text-xs font-semibold text-zinc-700 mb-1">
                Photo URL <span className="font-normal text-zinc-400">(Optional)</span>
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <ImageIcon
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-photo"
                    type="url"
                    value={photoUrl}
                    onChange={(e) => {
                      setPhotoUrl(e.target.value);
                      setAvatarFailed(false);
                    }}
                    placeholder="https://example.com/avatar.jpg"
                    className="w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 transition-all"
                  />
                </div>
                {validPhotoPreview && !avatarFailed && (
                  <img
                    src={photoUrl.trim()}
                    alt="Avatar preview"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="h-9 w-9 rounded-xl object-cover border border-zinc-200 shrink-0"
                  />
                )}
              </div>
            </div>

            {/* Password with eye toggle & live requirement checks */}
            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-zinc-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  aria-invalid={passwordErrors.length > 0}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordErrors.length > 0) setPasswordErrors([]);
                  }}
                  placeholder="Create a strong password"
                  className={`w-full rounded-xl border bg-white pl-9 pr-10 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition-all ${
                    passwordErrors.length > 0
                      ? 'border-red-400 focus:border-red-600 focus:ring-red-500/15'
                      : 'border-zinc-300 focus:border-emerald-700 focus:ring-emerald-700/15'
                  }`}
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
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[11px]">
                <span className={`inline-flex items-center gap-1 ${hasMinLen ? 'text-emerald-700 font-medium' : 'text-zinc-400'}`}>
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  6+ characters
                </span>
                <span className={`inline-flex items-center gap-1 ${hasUpper ? 'text-emerald-700 font-medium' : 'text-zinc-400'}`}>
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Uppercase
                </span>
                <span className={`inline-flex items-center gap-1 ${hasLower ? 'text-emerald-700 font-medium' : 'text-zinc-400'}`}>
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Lowercase
                </span>
              </div>
            </div>

            {formErrors.length > 0 && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800 space-y-1"
              >
                {formErrors.map((err) => (
                  <p key={err}>{err}</p>
                ))}
                {formErrors.some((err) => /already exists/i.test(err)) && (
                  <Link
                    to="/login"
                    state={{ registeredEmail: email.trim().toLowerCase() }}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-900 hover:underline pt-0.5"
                  >
                    <span>Log in instead</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-60 transition-all shadow-sm cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{submitting ? 'Creating account...' : 'Register'}</span>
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
            onClick={handleGoogleRegister}
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2 rounded-xl border border-zinc-300 bg-white text-sm font-semibold text-zinc-800 hover:bg-zinc-50 hover:border-zinc-400 active:scale-[0.99] transition-all cursor-pointer"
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

          <p className="text-center text-xs text-zinc-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-emerald-900 hover:underline">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>

      <footer className="relative z-10 w-full text-center text-[11px] text-emerald-100/75 shrink-0">
        Fresh neighborhood groceries · Secure checkout &amp; live delivery tracking
      </footer>
    </section>
  );
}
