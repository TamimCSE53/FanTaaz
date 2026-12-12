// src/admin/SalesPage.jsx
import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { getId } from '../utils/format';
import { PageHeader, btnDanger, btnPrimary, card, inputClass } from './AdminUI';

export default function SalesPage() {
  const { announcements, actions } = useStore();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const add = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Please enter an announcement message.');
      return;
    }

    setError('');
    setIsAdding(true);
    try {
      await actions.addAnnouncement(trimmed);
      setText('');
    } catch (err) {
      setError(err?.message || 'Failed to add announcement.');
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggle = async (announcement) => {
    const id = getId(announcement);
    setError('');
    setBusyId(id);
    try {
      await actions.toggleAnnouncement(id);
    } catch (err) {
      setError(err?.message || 'Failed to update announcement status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (announcement) => {
    const id = getId(announcement);
    if (!window.confirm('Delete this announcement?')) return;

    setError('');
    setBusyId(id);
    try {
      await actions.deleteAnnouncement(id);
    } catch (err) {
      setError(err?.message || 'Failed to delete announcement.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Mega sales and notices"
        subtitle="These messages scroll in the bar at the top of every page. Turn off Live to hide one."
      />

      <form onSubmit={add} className={`${card} p-6`}>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            className={inputClass}
            placeholder="e.g. MEGA SALE: 40% off laptops this weekend"
            value={text}
            disabled={isAdding}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError('');
            }}
          />
          <button type="submit" disabled={isAdding} className={btnPrimary}>
            {isAdding ? 'Adding...' : 'Add announcement'}
          </button>
        </div>
        {error && <p className="mt-2.5 text-sm font-medium text-rose-600">{error}</p>}
      </form>

      <div className={`${card} mt-6 divide-y divide-slate-100`}>
        {announcements.map((a) => {
          const id = getId(a);
          const isBusy = busyId === id;

          return (
            <div key={id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center">
              <p className="flex-1 text-sm font-medium text-slate-800">{a.text}</p>
              <div className="flex items-center gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={Boolean(a.active)}
                    disabled={isBusy}
                    onChange={() => handleToggle(a)}
                    className="size-4 accent-blue-700"
                  />
                  Live
                </label>
                <button
                  type="button"
                  disabled={isBusy}
                  className={btnDanger}
                  onClick={() => handleDelete(a)}
                >
                  {isBusy ? 'Working...' : 'Delete'}
                </button>
              </div>
            </div>
          );
        })}
        {!announcements.length && (
          <p className="px-6 py-10 text-center text-sm text-slate-500">No announcements yet.</p>
        )}
      </div>
    </>
  );
}