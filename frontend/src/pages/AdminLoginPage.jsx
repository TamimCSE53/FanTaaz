// src/pages/AdminLoginPage.jsx
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ADMIN_BASE, isAdminPath } from '../utils/adminPath';
import { EMAIL_REGEX } from '../utils/format';
import AuthLayout, { AuthField, authButton, authInput } from '../components/AuthLayout';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin, loading, startAdminLogin } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from =
    typeof location.state?.from === 'string' && isAdminPath(location.state.from)
      ? location.state.from
      : ADMIN_BASE;

  useEffect(() => {
    if (!loading && isAdmin) {
      navigate(from, { replace: true });
    }
  }, [loading, isAdmin, from, navigate]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const cleanEmail = form.email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return setError('Enter a valid email address.');
    }
    if (!form.password) {
      return setError('Enter your password.');
    }

    setSubmitting(true);
    try {
      await startAdminLogin({ email: cleanEmail, password: form.password, next: from });
      navigate('/verify');
    } catch (err) {
      setError(err?.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Admin sign in"
      subtitle="Restricted area. Only store administrators can sign in here."
      footer={
        <Link to="/" className="font-semibold text-blue-700 hover:underline">
          Back to store
        </Link>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <AuthField label="Admin email">
          <input
            type="email"
            autoComplete="username"
            className={authInput}
            placeholder="Enter admin email"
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

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600"
          >
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting} className={authButton}>
          {submitting ? 'Sending code...' : 'Continue'}
        </button>

        <p className="text-center text-xs text-slate-500">
          A 6-digit verification code will be sent to the admin email.
        </p>
      </form>
    </AuthLayout>
  );
}