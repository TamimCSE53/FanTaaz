// src/admin/ProductsPage.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { adminRoute } from '../utils/adminPath';
import { getId, getProductCategoryId, money, priceAfterDiscount } from '../utils/format';
import { PageHeader, btnDanger, btnPrimary, card, inputClass } from './AdminUI';

export default function ProductsPage() {
  const { products, categories, loading, actions } = useStore();
  const [filter, setFilter] = useState('all');
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  const list = products.filter(
    (p) => filter === 'all' || String(getProductCategoryId(p) ?? '') === String(filter)
  );

  const categoryName = (product) => {
    const catId = String(getProductCategoryId(product) ?? '');
    return (
      categories.find((c) => String(getId(c)) === catId)?.name ??
      product.category?.name ??
      'Unassigned'
    );
  };

  const handleDelete = async (product) => {
    const productId = getId(product);
    if (!window.confirm(`Delete "${product.title}"?`)) return;

    setError('');
    setDeletingId(productId);
    try {
      await actions.deleteProduct(productId);
    } catch (err) {
      setError(err?.message || 'Failed to delete product.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={`${products.length} products in total`}
        action={
          <Link to={adminRoute('products/new')} className={btnPrimary}>
            Add product
          </Link>
        }
      />

      <div className="mb-5 max-w-xs">
        <select
          aria-label="Filter by category"
          className={inputClass}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All categories</option>
          {categories.map((c) => {
            const catId = String(getId(c));
            return (
              <option key={catId} value={catId}>
                {c.name}
              </option>
            );
          })}
        </select>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
          {error}
        </p>
      )}

      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3">Product</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Price</th>
              <th className="px-5 py-3">Discount</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((p) => {
              const productId = getId(p);
              const isDeleting = deletingId === productId;
              const discount = Number(p.discount) || 0;

              return (
                <tr key={productId} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.title || 'Product'}
                            className="size-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-slate-400">No img</span>
                        )}
                      </div>
                      <span className="font-semibold text-slate-900">{p.title}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{categoryName(p)}</td>
                  <td className="px-5 py-3 font-semibold text-slate-900">
                    {money(priceAfterDiscount(p))}
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {discount > 0 ? `${discount}%` : '—'}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2">
                      <Link
                        to={adminRoute(`products/${productId}/edit`)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:border-blue-700 hover:text-blue-700"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        disabled={isDeleting}
                        className={btnDanger}
                        onClick={() => handleDelete(p)}
                      >
                        {isDeleting ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!list.length && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                  {loading ? 'Loading products...' : 'No products yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
