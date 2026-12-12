// src/pages/VerifyPage.jsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth, RESEND_COOLDOWN_MS } from '../context/AuthContext';
import { ADMIN_BASE, ADMIN_LOGIN_PATH } from '../utils/adminPath';
import AuthLayout, { authButton } from '../components/AuthLayout';

const LENGTH = 6;

const formatTime = (seconds) => {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
};

export default function VerifyPage() {
  const { pending, isLoggedIn, isAdmin, verifyCode, resendCode, cancelVerification } = useAuth();
  const [digits, setDigits] = useState(Array(LENGTH).fill(''));
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [redirectTo, setRedirectTo] = useState(null);
  const [now, setNow] = useState(Date.now());
  const inputs = useRef([]);

  // Tick once a second for the countdown and resend timer.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  const code = digits.join('');
  const expiresIn = pending ? Math.max(0, Math.ceil((pending.expiresAt - now) / 1000)) : 0;
  const resendIn = pending
    ? Math.max(0, Math.ceil((pending.lastSentAt + RESEND_COOLDOWN_MS - now) / 1000))
    : 0;
  const expired = Boolean(pending) && expiresIn === 0;

  const submit = useCallback(async () => {
    if (!pending || expired || code.length !== LENGTH) return;
    setError('');
    setInfo('');
    try {
      const { next, user } = await verifyCode(code);
      const fallback = user?.role === 'admin' ? ADMIN_BASE : '/';
      setRedirectTo(next || fallback);
    } catch (err) {
      setError(err?.message || 'Verification failed.');
      setDigits(Array(LENGTH).fill(''));
      inputs.current[0]?.focus();
    }
  }, [pending, expired, code, verifyCode]);

  // Submit automatically once all 6 digits are entered.
  useEffect(() => {
    if (code.length === LENGTH && !expired) {
      submit();
    }
  }, [code, expired, submit]);

  if (redirectTo) return <Navigate to={redirectTo} replace />;
  if (!pending) {
    return <Navigate to={isAdmin ? ADMIN_BASE : isLoggedIn ? '/' : '/signup'} replace />;
  }

  const setDigit = (i, value) => {
    const clean = value.replace(/\D/g, '');
    // If a digit is already in the box, typing a new one keeps only the new digit.
    const incoming = digits[i] && clean.length === 2 ? clean.replace(digits[i], '') : clean;

    if (!incoming) {
      setDigits((d) => d.map((x, k) => (k === i ? '' : x)));
      return;
    }

    setDigits((d) => {
      const next = [...d];
      for (let k = 0; k < incoming.length && i + k < LENGTH; k++) {
        next[i + k] = incoming[k];
      }
      return next;
    });
    inputs.current[Math.min(i + incoming.length, LENGTH - 1)]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      e.preventDefault();
      setDigits((d) => d.map((x, k) => (k === i - 1 ? '' : x)));
      inputs.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, LENGTH);
    if (!text) return;
    e.preventDefault();
    setDigits(text.padEnd(LENGTH, '').split(''));
    inputs.current[Math.min(text.length, LENGTH) - 1]?.focus();
  };

  const resend = async () => {
    setError('');
    try {
      await resendCode();
      setDigits(Array(LENGTH).fill(''));
      setInfo('A new code has been sent to your email.');
      inputs.current[0]?.focus();
    } catch (err) {
      setError(err?.message || 'Unable to resend code.');
    }
  };

  const isAdminVerify = pending.purpose === 'admin-login';
  const heading = isAdminVerify
    ? 'Admin verification'
    : pending.purpose === 'signup'
      ? 'Confirm your email'
      : 'Enter your code';
  const detail = isAdminVerify
    ? 'to finish signing in to the admin portal.'
    : pending.purpose === 'signup'
      ? 'to finish creating your account.'
      : 'to finish signing in.';

  return (
    <AuthLayout
      title={heading}
      subtitle={`We sent a 6-digit code to ${pending.email}, ${detail}`}
      footer={
        <Link
          to={isAdminVerify ? ADMIN_LOGIN_PATH : pending.purpose === 'signup' ? '/signup' : '/login'}
          onClick={cancelVerification}
          className="font-semibold text-blue-700 hover:underline"
        >
          Use a different email
        </Link>
      }
    >
      <div className="grid grid-cols-6 gap-1.5 sm:gap-3">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => (inputs.current[i] = el)}
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${i + 1}`}
            value={d}
            disabled={expired}
            onChange={(e) => setDigit(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            className="h-12 w-full min-w-0 rounded-xl border border-slate-300 bg-white text-center text-lg font-bold text-slate-900 outline-none transition focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 disabled:bg-slate-100 sm:h-14 sm:text-xl"
          />
        ))}
      </div>

      <p className={`mt-4 text-center text-sm ${expired ? 'font-semibold text-rose-600' : 'text-slate-500'}`}>
        {expired ? 'This code has expired. Request a new one.' : `Code expires in ${formatTime(expiresIn)}`}
      </p>

      {error && (
        <p role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
          {error}
        </p>
      )}
      {info && (
        <p className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {info}
        </p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={code.length !== LENGTH || expired}
        className={`${authButton} mt-6`}
      >
        Verify and continue
      </button>

      <div className="mt-6 text-center text-sm text-slate-600">
        Didn&apos;t get the code?{' '}
        {resendIn > 0 ? (
          <span className="font-semibold text-slate-400">Resend in {resendIn}s</span>
        ) : (
          <button type="button" onClick={resend} className="cursor-pointer font-semibold text-blue-700 hover:underline">
            Resend code
          </button>
        )}
      </div>
    </AuthLayout>
  );
}
