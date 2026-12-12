// src/pages/SignupPage.jsx
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { EMAIL_REGEX } from '../utils/format';
import AuthLayout, { AuthField, authButton, authInput } from '../components/AuthLayout';

export default function SignupPage() {
  const navigate = useNavigate();
  const { isLoggedIn, startSignup } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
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
    if (!form.name.trim()) return setError('Enter your full name.');
    if (!EMAIL_REGEX.test(cleanEmail)) return setError('Enter a valid email address.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      await startSignup({
        name: form.name.trim(),
        email: cleanEmail,
        password: form.password,
      });
      navigate('/verify');
    } catch (err) {
      setError(err?.message || 'Unable to sign up. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="We will email you a 6-digit code to confirm your address."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-blue-700 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <AuthField label="Full name">
          <input
            autoComplete="name"
            className={authInput}
            placeholder="Your name"
            value={form.name}
            onChange={set('name')}
            disabled={submitting}
          />
        </AuthField>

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
            autoComplete="new-password"
            className={authInput}
            placeholder="At least 8 characters"
            value={form.password}
            onChange={set('password')}
            disabled={submitting}
          />
        </AuthField>

        <AuthField label="Confirm password">
          <input
            type="password"
            autoComplete="new-password"
            className={authInput}
            placeholder="Re-enter password"
            value={form.confirm}
            onChange={set('confirm')}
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
    </AuthLayout>
  );
}
