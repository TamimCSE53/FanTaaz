// src/pages/ProfilePage.jsx
import { useEffect, useId, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ADMIN_BASE } from '../utils/adminPath';

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 disabled:bg-slate-100 disabled:text-slate-500';
const btnPrimary =
  'inline-flex cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800 disabled:cursor-not-allowed disabled:opacity-50';
const btnGhost =
  'inline-flex cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-700 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const formatDate = (value) => {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleDateString();
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const fileInputId = useId();
  const { user, loading, isLoggedIn, isAdmin, updateProfile, uploadAvatar, changePassword, logout } =
    useAuth();

  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name ?? '');
      setAvatarUrl(user.avatar ?? '');
    }
  }, [user]);

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-500">
        Loading profile...
      </div>
    );
  }

  if (!isLoggedIn) return <Navigate to="/login" replace />;

  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || '?';

  const handleAvatarFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setProfileMsg({ type: 'error', text: 'Choose a PNG, JPG, or WebP image.' });
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setProfileMsg({ type: 'error', text: 'Profile picture must be under 2 MB.' });
      return;
    }

    setProfileMsg({ type: '', text: '' });
    setUploadingAvatar(true);
    try {
      const updated = await uploadAvatar(file);
      setAvatarUrl(updated.avatar ?? '');
      setProfileMsg({ type: 'ok', text: 'Profile picture updated.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err?.message || 'Failed to upload profile picture.' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setProfileMsg({ type: '', text: '' });
    setUploadingAvatar(true);
    try {
      await updateProfile({ avatar: '' });
      setAvatarUrl('');
      setProfileMsg({ type: 'ok', text: 'Profile picture removed.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err?.message || 'Failed to remove profile picture.' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    if (savingProfile) return;
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      return setProfileMsg({ type: 'error', text: 'Name must be at least 2 characters.' });
    }

    setProfileMsg({ type: '', text: '' });
    setSavingProfile(true);
    try {
      await updateProfile({ name: cleanName, avatar: avatarUrl.trim() });
      setProfileMsg({ type: 'ok', text: 'Profile updated.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err?.message || 'Unable to update profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (savingPw) return;
    if (!pwForm.currentPassword) {
      return setPwMsg({ type: 'error', text: 'Enter your current password.' });
    }
    if (pwForm.newPassword.length < 8) {
      return setPwMsg({ type: 'error', text: 'New password must be at least 8 characters.' });
    }
    if (pwForm.newPassword !== pwForm.confirm) {
      return setPwMsg({ type: 'error', text: 'New passwords do not match.' });
    }

    setPwMsg({ type: '', text: '' });
    setSavingPw(true);
    try {
      await changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
      setPwMsg({ type: 'ok', text: 'Password updated successfully.' });
    } catch (err) {
      setPwMsg({ type: 'error', text: err?.message || 'Unable to update password.' });
    } finally {
      setSavingPw(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">My Profile</h1>
          <p className="mt-1 text-sm text-slate-500">Manage your account details, photo, and password.</p>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link to={ADMIN_BASE} className={btnGhost}>
              Admin Panel
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-100"
          >
            Log out
          </button>
        </div>
      </div>

      {/* Account Overview & Avatar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-700 to-indigo-700 text-2xl font-bold text-white shadow-md">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name || 'Profile'} className="size-full object-cover" />
            ) : (
              initial
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold text-slate-900">{user?.name}</h2>
              <span
                className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                  isAdmin ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {isAdmin ? 'Admin' : 'Customer'}
              </span>
            </div>
            <p className="text-sm text-slate-600">{user?.email}</p>
            <p className="text-xs text-slate-400">
              Account type: {isAdmin ? 'Store Administrator (Yes, you are Admin)' : 'Standard Customer (Not Admin)'}
              {' · '}
              Joined: {formatDate(user?.joinedAt ?? user?.createdAt)}
            </p>
          </div>
        </div>

        <form onSubmit={saveProfile} className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor={fileInputId} className={btnGhost}>
              {uploadingAvatar ? 'Uploading...' : 'Set profile picture'}
            </label>
            <input
              id={fileInputId}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploadingAvatar}
              onChange={handleAvatarFile}
              className="sr-only"
            />
            {user?.avatar && (
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={handleRemoveAvatar}
                className="cursor-pointer rounded-lg px-3 py-1.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
              >
                Remove photo
              </button>
            )}
            <span className="text-xs text-slate-500">PNG, JPG, or WebP up to 2 MB</span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-slate-700">Full name</span>
              <input
                className={inputClass}
                value={name}
                disabled={savingProfile}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-slate-700">Email</span>
              <input className={inputClass} value={user?.email ?? ''} disabled readOnly />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-sm font-semibold text-slate-700">Profile picture URL (optional)</span>
              <input
                type="url"
                className={inputClass}
                placeholder="https://..."
                value={avatarUrl}
                disabled={savingProfile}
                onChange={(e) => setAvatarUrl(e.target.value)}
              />
            </label>
          </div>

          {profileMsg.text && (
            <p
              role={profileMsg.type === 'error' ? 'alert' : 'status'}
              className={`rounded-xl px-4 py-3 text-sm font-medium ${
                profileMsg.type === 'error'
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {profileMsg.text}
            </p>
          )}

          <button type="submit" disabled={savingProfile} className={btnPrimary}>
            {savingProfile ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </section>

      {/* Update Password */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <h2 className="text-lg font-bold text-slate-900">Update password</h2>
        <p className="mt-1 text-sm text-slate-500">Enter your current password to set a new one.</p>

        <form onSubmit={savePassword} noValidate className="mt-5 space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">Current password</span>
            <input
              type="password"
              autoComplete="current-password"
              className={inputClass}
              value={pwForm.currentPassword}
              disabled={savingPw}
              onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-slate-700">New password</span>
              <input
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                className={inputClass}
                value={pwForm.newPassword}
                disabled={savingPw}
                onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-slate-700">Confirm new password</span>
              <input
                type="password"
                autoComplete="new-password"
                className={inputClass}
                value={pwForm.confirm}
                disabled={savingPw}
                onChange={(e) => setPwForm((f) => ({ ...f, confirm: e.target.value }))}
              />
            </label>
          </div>

          {pwMsg.text && (
            <p
              role={pwMsg.type === 'error' ? 'alert' : 'status'}
              className={`rounded-xl px-4 py-3 text-sm font-medium ${
                pwMsg.type === 'error'
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {pwMsg.text}
            </p>
          )}

          <button type="submit" disabled={savingPw} className={btnPrimary}>
            {savingPw ? 'Updating...' : 'Update password'}
          </button>
        </form>
      </section>
    </div>
  );
}
