import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, X, Leaf } from 'lucide-react';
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
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'customer' | 'manager'>('customer');
  const [storeName, setStoreName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);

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
      });
      showToast(
        `Welcome, ${user.name}! Your ${user.role === 'manager' ? 'Store Manager' : 'Customer'} account is ready.`,
        'success'
      );
      navigate('/dashboard', { replace: true });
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
      const user = await googleLogin({ role });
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

  return (
    <section className="relative w-full min-h-screen flex flex-col items-center justify-center px-4 py-6 sm:py-8 overflow-x-hidden no-scrollbar">
      {/* Atmospheric Market Background */}
      <img
        src="/src/assets/images/hero_dairy_bakery_1797496520812.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover scale-105"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#0B2419]/88 via-[#123828]/80 to-[#184331]/85 backdrop-blur-[3px]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(167,243,208,0.16),transparent_55%)]"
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

      <div className="relative z-10 mx-auto w-full max-w-md rounded-2xl border border-white/60 bg-white/95 backdrop-blur-md p-5 sm:p-6 space-y-3 shadow-2xl">
        {/* Card Close Button */}
        <Link
          to="/"
          aria-label="Close registration and return home"
          title="Close"
          className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-800"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </Link>

        <div className="pr-8">
          <p className="text-[11px] font-medium text-emerald-800 mb-0.5">Create Account</p>
          <h1 className="font-display text-2xl font-semibold text-zinc-900 leading-tight">
            Join GreenBasket
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Register as a Customer or a Store Manager to get started.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-zinc-700 mb-1">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formErrors.length > 0) setFormErrors([]);
              }}
              placeholder="Your full name"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-zinc-700 mb-1">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div>
            <label htmlFor="reg-photo" className="block text-xs font-medium text-zinc-700 mb-1">
              Photo URL (Optional)
            </label>
            <input
              id="reg-photo"
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div>
            <label htmlFor="reg-role" className="block text-xs font-medium text-zinc-700 mb-1">
              Role Selection
            </label>
            <select
              id="reg-role"
              value={role}
              onChange={(e) => setRole(e.target.value as 'customer' | 'manager')}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:border-emerald-800"
            >
              <option value="customer">Normal User (Customer)</option>
              <option value="manager">Store Manager</option>
            </select>
          </div>

          {role === 'manager' && (
            <div>
              <label htmlFor="reg-store-name" className="block text-xs font-medium text-zinc-700 mb-1">
                Store Name
              </label>
              <input
                id="reg-store-name"
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="Oakwood Organic Grocer"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>
          )}

          <div>
            <label htmlFor="reg-password" className="block text-xs font-medium text-zinc-700 mb-1">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              required
              value={password}
              aria-invalid={passwordErrors.length > 0}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordErrors.length > 0) setPasswordErrors([]);
              }}
              placeholder="Create a strong password"
              className={`w-full rounded-lg border bg-white px-3 py-1.5 text-sm focus:outline-none ${
                passwordErrors.length > 0
                  ? 'border-red-400 focus:border-red-600'
                  : 'border-zinc-300 focus:border-emerald-800'
              }`}
            />
            {passwordErrors.length > 0 && (
              <div role="alert" className="mt-1 space-y-0.5 text-[11px] text-red-700">
                {passwordErrors.map((err) => (
                  <p key={err}>{err}</p>
                ))}
              </div>
            )}
          </div>

          {formErrors.length > 0 && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 space-y-0.5">
              {formErrors.map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer mt-1"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Register</span>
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
          onClick={handleGoogleRegister}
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

        <p className="text-center text-xs text-zinc-600 pt-0.5">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-emerald-900 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
