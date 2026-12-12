// src/admin/UsersPage.jsx
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { getId } from '../utils/format';
import { PageHeader, btnDanger, card } from './AdminUI';

const formatJoined = (user) => {
  const raw = user?.joinedAt ?? user?.createdAt;
  if (!raw) return '—';
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? String(raw) : parsed.toLocaleDateString();
};

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { users, loading, actions } = useStore();
  const [removingId, setRemovingId] = useState(null);
  const [error, setError] = useState('');

  const currentUserId = String(getId(currentUser) ?? '');
  const currentUserEmail = String(currentUser?.email ?? '').trim().toLowerCase();

  const isSameAccount = (target) => {
    const targetId = String(getId(target) ?? '');
    const targetEmail = String(target?.email ?? '').trim().toLowerCase();
    return (
      (currentUserId && targetId === currentUserId) ||
      (currentUserEmail && targetEmail === currentUserEmail)
    );
  };

  const handleRemove = async (user) => {
    const userId = getId(user);
    if (isSameAccount(user)) {
      setError('You cannot remove your own account.');
      return;
    }
    if (!window.confirm(`Remove ${user.name}?`)) return;

    setError('');
    setRemovingId(userId);
    try {
      await actions.deleteUser(userId);
    } catch (err) {
      setError(err?.message || 'Failed to remove user.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <>
      <PageHeader title="Users" subtitle={`${users.length} registered users`} />

      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
          {error}
        </p>
      )}

      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Email</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Joined</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => {
              const userId = getId(u);
              const isSelf = isSameAccount(u);
              const isRemoving = removingId === userId;

              return (
                <tr key={userId} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-semibold text-slate-900">{u.name}</td>
                  <td className="px-5 py-3 text-slate-600">{u.email}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                        u.role === 'admin'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{formatJoined(u)}</td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      disabled={isSelf || isRemoving}
                      title={isSelf ? 'Cannot remove your own account' : undefined}
                      className={btnDanger}
                      onClick={() => handleRemove(u)}
                    >
                      {isRemoving ? 'Removing...' : 'Remove'}
                    </button>
                  </td>
                </tr>
              );
            })}
            {!users.length && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                  {loading ? 'Loading users...' : 'No users yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
