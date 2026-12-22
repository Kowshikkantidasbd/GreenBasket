import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, ArrowLeft } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import { useToast } from '../context/ToastContext.tsx';
import { validatePassword } from '../lib/pricing.ts';

export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [step, setStep] = useState<'verify' | 'reset'>('verify');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'reset') {
      const check = validatePassword(newPassword);
      if (!check.valid) {
        showToast(check.errors[0], 'error');
        return;
      }
    }

    try {
      setLoading(true);
      const res = await apiFetch<{ message: string; canReset?: boolean; resetToken?: string }>(
        '/api/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({
            email,
            newPassword: step === 'reset' ? newPassword : undefined,
            resetToken: step === 'reset' ? resetToken : undefined,
          }),
        }
      );
      showToast(res.message, 'success');
      if (step === 'verify' && res.canReset && res.resetToken) {
        setResetToken(res.resetToken);
        setStep('reset');
      } else if (step === 'reset') {
        navigate('/login');
      }
    } catch (err) {
      showToast((err as Error).message || 'Could not reset password.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-14">
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-8 space-y-6">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Login</span>
        </Link>

        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-900">Reset Password</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Enter your account email to verify and choose a new password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fp-email" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Account Email
            </label>
            <input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={step === 'reset'}
              className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          {step === 'reset' && (
            <div>
              <label htmlFor="fp-pass" className="block text-xs font-medium text-zinc-700 mb-1.5">
                New Password (6+ chars, upper & lowercase)
              </label>
              <input
                id="fp-pass"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-800 cursor-pointer"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{step === 'verify' ? 'Verify Account' : 'Update Password'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
