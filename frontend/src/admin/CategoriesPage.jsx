// src/admin/CategoriesPage.jsx
import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { getId, getProductCategoryId } from '../utils/format';
import { PageHeader, btnDanger, btnPrimary, card, inputClass } from './AdminUI';

export default function CategoriesPage() {
  const { categories, products, actions } = useStore();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  const add = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a category name.');
      return;
    }

    const duplicate = categories.some(
      (c) => c.name?.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setError('That category already exists.');
      return;
    }

    setError('');
    setIsAdding(true);
    try {
      await actions.addCategory(trimmed);
      setName('');
    } catch (err) {
      setError(err?.message || 'Failed to add category.');
    } finally {
      setIsAdding(false);
    }
  };

  const confirmDelete = async (id) => {
    setError('');
    setPendingDeleteId(id);
    try {
      await actions.deleteCategory(id);
    } catch (err) {
      setError(err?.message || 'Failed to delete category.');
    } finally {
      setPendingDeleteId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="These appear in the dropdown menu and in the product form."
      />

      <form onSubmit={add} className={`${card} p-6`}>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            className={inputClass}
            placeholder="e.g. Laptops"
            value={name}
            disabled={isAdding}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
          />
          <button type="submit" disabled={isAdding} className={btnPrimary}>
            {isAdding ? 'Adding...' : 'Add category'}
          </button>
        </div>
        {error && <p className="mt-2.5 text-sm font-medium text-rose-600">{error}</p>}
      </form>

      <div className={`${card} mt-6 divide-y divide-slate-100`}>
        {categories.map((c) => {
          const catId = getId(c);
          const count = products.filter(
            (p) => String(getProductCategoryId(p) ?? '') === String(catId)
          ).length;
          const isBusy = pendingDeleteId === catId;

          return (
            <div key={catId} className="flex items-center justify-between gap-4 px-6 py-4">
              <div>
                <p className="font-semibold text-slate-900">{c.name}</p>
                <p className="text-xs text-slate-500">
                  {count} product{count === 1 ? '' : 's'}
                </p>
              </div>
              <button
                type="button"
                disabled={isBusy}
                className={btnDanger}
                onClick={() => {
                  const msg = count
                    ? `Delete "${c.name}" and its ${count} product(s)?`
                    : `Delete "${c.name}"?`;
                  if (window.confirm(msg)) confirmDelete(catId);
                }}
              >
                {isBusy ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          );
        })}
        {!categories.length && (
          <p className="px-6 py-10 text-center text-sm text-slate-500">No categories yet.</p>
        )}
      </div>
    </>
  );
}