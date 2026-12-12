// src/pages/ProfilePage.jsx
import { useEffect, useId, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import * as ordersApi from '../api/orders';
import OrderPaymentBox from '../components/OrderPaymentBox';
import { useAuth } from '../context/AuthContext';
import { ADMIN_BASE, adminRoute } from '../utils/adminPath';
import { getId, money } from '../utils/format';

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 disabled:bg-slate-100 disabled:text-slate-500';
const btnPrimary =
  'inline-flex cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800 disabled:cursor-not-allowed disabled:opacity-50';
const btnGhost =
  'inline-flex cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-700 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const ORDER_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STATUS_BADGE = {
  processing: 'bg-amber-100 text-amber-800',
  shipped: 'bg-blue-100 text-blue-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-rose-100 text-rose-700',
};

const STEPS = [
  { key: 'processing', label: 'Order Placed' },
  { key: 'shipped', label: 'Shipped / On the way' },
  { key: 'delivered', label: 'Delivered' },
];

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

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderFilter, setOrderFilter] = useState('all');
  const [orderError, setOrderError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    if (user) {
      setName(user.name ?? '');
      setAvatarUrl(user.avatar ?? '');
    }
  }, [user]);

  useEffect(() => {
    if (!isLoggedIn || isAdmin) return undefined;
    let active = true;
    setOrdersLoading(true);
    ordersApi
      .getMyOrders()
      .then((list) => {
        if (active) setOrders(list);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isLoggedIn, isAdmin]);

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

  const handleCancelOrder = async (order) => {
    const id = getId(order);
    if (!window.confirm(`Cancel order ${order.orderNumber}?`)) return;
    setOrderError('');
    setCancellingId(id);
    try {
      const updated = await ordersApi.cancelOrder(id);
      setOrders((prev) => prev.map((o) => (getId(o) === id ? updated : o)));
    } catch (err) {
      setOrderError(err?.message || 'Unable to cancel order.');
    } finally {
      setCancellingId(null);
    }
  };

  const visibleOrders =
    orderFilter === 'all' ? orders : orders.filter((o) => o.status === orderFilter);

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

      {/* Order History & Tracking */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Order History & Tracking</h2>
            <p className="mt-1 text-sm text-slate-500">
              {isAdmin
                ? 'View and update all customer order statuses from the Admin Orders panel.'
                : 'Track your orders through placement, shipping, and delivery.'}
            </p>
          </div>
          {isAdmin && (
            <Link to={adminRoute('orders')} className={btnPrimary}>
              Manage Orders
            </Link>
          )}
        </div>

        {!isAdmin && (
          <>
            <div className="mt-5 flex flex-wrap gap-2">
              {ORDER_FILTERS.map((f) => {
                const count =
                  f.value === 'all'
                    ? orders.length
                    : orders.filter((o) => o.status === f.value).length;
                const active = orderFilter === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setOrderFilter(f.value)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-blue-700 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f.label} ({count})
                  </button>
                );
              })}
            </div>

            {orderError && (
              <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
                {orderError}
              </p>
            )}

            <div className="mt-5 space-y-4">
              {ordersLoading ? (
                <p className="py-8 text-center text-sm text-slate-500">Loading your orders...</p>
              ) : visibleOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500">
                  {orders.length ? `No ${orderFilter} orders.` : 'You have not placed any orders yet.'}
                </div>
              ) : (
                visibleOrders.map((order) => {
                  const id = getId(order);
                  const stepIdx = STEPS.findIndex((s) => s.key === order.status);
                  const isCancelled = order.status === 'cancelled';

                  return (
                    <article key={id} className="rounded-2xl border border-slate-200 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                          <p className="font-bold text-slate-900">{order.orderNumber}</p>
                          <p className="text-xs text-slate-500">
                            Placed on {formatDate(order.createdAt)} · Payment:{' '}
                            <span className="uppercase">{order.paymentMethod}</span> (
                            <span
                              className={`font-semibold capitalize ${
                                order.paymentStatus === 'paid'
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {order.paymentStatus}
                            </span>
                            )
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              STATUS_BADGE[order.status] ?? 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {order.status}
                          </span>
                          <span className="text-base font-bold text-slate-900">
                            {money(order.total)}
                          </span>
                        </div>
                      </div>

                      {!isCancelled ? (
                        <div className="mt-4 grid grid-cols-3 gap-2">
                          {STEPS.map((s, idx) => {
                            const reached = stepIdx >= idx;
                            return (
                              <div key={s.key} className="space-y-1.5">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    reached ? 'bg-blue-700' : 'bg-slate-200'
                                  }`}
                                />
                                <p
                                  className={`text-[11px] font-semibold sm:text-xs ${
                                    reached ? 'text-blue-700' : 'text-slate-400'
                                  }`}
                                >
                                  {s.label}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="mt-3 text-xs font-semibold text-rose-600">
                          This order was cancelled.
                        </p>
                      )}

                      <ul className="mt-4 space-y-1.5 text-sm text-slate-700">
                        {(order.items ?? []).map((item, idx) => (
                          <li key={`${item.product}-${idx}`} className="flex justify-between gap-3">
                            <span className="truncate">
                              {item.title} <span className="text-slate-400">× {item.qty}</span>
                            </span>
                            <span className="shrink-0 font-medium text-slate-900">
                              {money(item.unitPrice * item.qty)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <OrderPaymentBox
                        order={order}
                        onUpdated={(updated) =>
                          setOrders((prev) =>
                            prev.map((o) => (getId(o) === id ? updated : o))
                          )
                        }
                      />

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>
                          Ship to: {order.shippingAddress?.fullName}, {order.shippingAddress?.line1},{' '}
                          {order.shippingAddress?.city} ({order.shippingAddress?.phone})
                        </span>
                        {order.status === 'processing' && (
                          <button
                            type="button"
                            disabled={cancellingId === id}
                            onClick={() => handleCancelOrder(order)}
                            className="cursor-pointer font-semibold text-rose-600 hover:underline disabled:opacity-50"
                          >
                            {cancellingId === id ? 'Cancelling...' : 'Cancel order'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
