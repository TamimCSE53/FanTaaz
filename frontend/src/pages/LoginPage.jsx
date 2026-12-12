// src/pages/LoginPage.jsx
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { EMAIL_REGEX } from '../utils/format';
import AuthLayout, { AuthField, authButton, authInput } from '../components/AuthLayout';

export default function LoginPage() {
  const navigate = useNavigate();
  const { isLoggedIn, login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isLoggedIn) navigate('/', { replace: true });
  }, [isLoggedIn, navigate]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const cleanEmail = form.email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) return setError('Enter a valid email address.');
    if (!form.password) return setError('Enter your password.');

    setSubmitting(true);
    try {
      await login({ email: cleanEmail, password: form.password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to log in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to track orders, save your cart, and check out faster."
      footer={
        <>
          New to Wasir Express?{' '}
          <Link to="/signup" className="font-semibold text-blue-700 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <AuthField label="Email">
          <input
            type="email"
            autoComplete="email"
            className={authInput}
            placeholder="you@example.com"
            value={form.email}
            onChange={set('email')}
            disabled={submitting}
          />
        </AuthField>

        <AuthField label="Password">
          <input
            type="password"
            autoComplete="current-password"
            className={authInput}
            placeholder="Your password"
            value={form.password}
            onChange={set('password')}
            disabled={submitting}
          />
        </AuthField>

        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-xs font-semibold text-blue-700 hover:underline">
            Forgot password?
          </Link>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting} className={authButton}>
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  );
}
