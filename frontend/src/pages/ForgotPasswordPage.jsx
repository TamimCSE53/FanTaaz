// src/pages/ForgotPasswordPage.jsx
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as authApi from '../api/auth';
import { EMAIL_REGEX } from '../utils/format';
import { RESEND_COOLDOWN_MS, useAuth } from '../context/AuthContext';
import AuthLayout, { AuthField, authButton, authInput } from '../components/AuthLayout';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const [step, setStep] = useState('email'); // 'email' | 'code' | 'reset' | 'done'
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [lastSentAt, setLastSentAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isLoggedIn) navigate('/', { replace: true });
  }, [isLoggedIn, navigate]);

  useEffect(() => {
    if (step !== 'code') return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [step]);

  const resendIn = Math.max(0, Math.ceil((lastSentAt + RESEND_COOLDOWN_MS - now) / 1000));

  const requestCode = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setInfo('');

    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) return setError('Enter a valid email address.');

    setSubmitting(true);
    try {
      const data = await authApi.forgotPassword({ email: cleanEmail });
      setEmail(cleanEmail);
      setLastSentAt(data?.lastSentAt || Date.now());
      setNow(Date.now());
      setStep('code');
      setInfo(`We sent a 6-digit verification code to ${cleanEmail}.`);
    } catch (err) {
      setError(err?.message || 'Unable to send verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const verifyCode = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setInfo('');

    const cleanCode = code.trim();
    if (!/^\d{6}$/.test(cleanCode)) return setError('Enter the 6-digit verification code.');

    setSubmitting(true);
    try {
      const data = await authApi.verifyResetCode({ email, code: cleanCode });
      setResetToken(data.resetToken);
      setStep('reset');
    } catch (err) {
      setError(err?.message || 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (submitting || resendIn > 0) return;
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const data = await authApi.resendOtp({ email, purpose: 'forgot-password' });
      setLastSentAt(data?.lastSentAt || Date.now());
      setNow(Date.now());
      setInfo('A new verification code has been sent.');
    } catch (err) {
      setError(err?.message || 'Unable to resend code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirm) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      await authApi.resetPassword({ resetToken, password });
      setStep('done');
    } catch (err) {
      setError(err?.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const titles = {
    email: ['Forgot password', 'Enter your account email to receive a 6-digit verification code.'],
    code: ['Verify your email', `Enter the 6-digit code sent to ${email}.`],
    reset: ['Set new password', 'Choose a strong password for your account.'],
    done: ['Password updated', 'You can now sign in with your new password.'],
  };

  const [title, subtitle] = titles[step];

  return (
    <AuthLayout
      title={title}
      subtitle={subtitle}
      footer={
        <>
          Remember your password?{' '}
          <Link to="/login" className="font-semibold text-blue-700 hover:underline">
            Back to log in
          </Link>
        </>
      }
    >
      {step === 'email' && (
        <form onSubmit={requestCode} noValidate className="space-y-5">
          <AuthField label="Email">
            <input
              type="email"
              autoComplete="email"
              className={authInput}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
            />
          </AuthField>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting} className={authButton}>
            {submitting ? 'Sending code...' : 'Send verification code'}
          </button>
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={verifyCode} noValidate className="space-y-5">
          <AuthField label="6-digit verification code">
            <input
              inputMode="numeric"
              maxLength={6}
              className={`${authInput} text-center text-lg font-bold tracking-[0.4em]`}
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              disabled={submitting}
            />
          </AuthField>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
              {error}
            </p>
          )}
          {info && (
            <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              {info}
            </p>
          )}

          <button type="submit" disabled={submitting || code.length !== 6} className={authButton}>
            {submitting ? 'Verifying...' : 'Verify code'}
          </button>

          <div className="text-center text-sm text-slate-600">
            Didn&apos;t get the code?{' '}
            {resendIn > 0 ? (
              <span className="font-semibold text-slate-400">Resend in {resendIn}s</span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                className="cursor-pointer font-semibold text-blue-700 hover:underline"
              >
                Resend code
              </button>
            )}
          </div>
        </form>
      )}

      {step === 'reset' && (
        <form onSubmit={handleReset} noValidate className="space-y-5">
          <AuthField label="New password">
            <input
              type="password"
              autoComplete="new-password"
              className={authInput}
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
            />
          </AuthField>

          <AuthField label="Confirm password">
            <input
              type="password"
              autoComplete="new-password"
              className={authInput}
              placeholder="Re-enter password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              disabled={submitting}
            />
          </AuthField>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting} className={authButton}>
            {submitting ? 'Updating password...' : 'Reset password'}
          </button>
        </form>
      )}

      {step === 'done' && (
        <div className="space-y-5 text-center">
          <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            Your password has been reset successfully.
          </p>
          <Link to="/login" className={`${authButton} block text-center`}>
            Go to log in
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
