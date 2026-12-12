// src/admin/ProductForm.jsx
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { adminRoute } from '../utils/adminPath';
import { getId, getProductCategoryId, money, priceAfterDiscount } from '../utils/format';
import { Field, ImageInput, PageHeader, btnGhost, btnPrimary, card, inputClass } from './AdminUI';

const createEmptyForm = (defaultCategoryId = '') => ({
  categoryId: defaultCategoryId,
  title: '',
  description: '',
  features: '',
  price: '',
  discount: 0,
  image: '',
});

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { categories, products, loading, actions } = useStore();

  const existing = id
    ? products.find((p) => String(getId(p)) === String(id))
    : null;

  const defaultCatId = categories[0] ? String(getId(categories[0])) : '';
  const [form, setForm] = useState(() => createEmptyForm(defaultCatId));
  const [hydratedKey, setHydratedKey] = useState(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const targetKey = id ? `edit:${id}` : 'new';

    if (id && existing && hydratedKey !== targetKey) {
      setForm({
        categoryId: String(getProductCategoryId(existing) ?? defaultCatId),
        title: existing.title ?? '',
        description: existing.description ?? '',
        features: Array.isArray(existing.features) ? existing.features.join('\n') : '',
        price: existing.price ?? '',
        discount: existing.discount ?? 0,
        image: existing.image ?? '',
      });
      setHydratedKey(targetKey);
      setError('');
      return;
    }

    if (!id && hydratedKey !== 'new') {
      setForm(createEmptyForm(defaultCatId));
      setHydratedKey('new');
      setError('');
      return;
    }

    if (!id && !form.categoryId && defaultCatId) {
      setForm((f) => ({ ...f, categoryId: defaultCatId }));
    }
  }, [id, existing, defaultCatId, hydratedKey, form.categoryId]);

  if (id && !loading && !existing) {
    return <Navigate to={adminRoute('products')} replace />;
  }

  if (id && loading && !existing) {
    return <p className="text-sm text-slate-500">Loading product...</p>;
  }

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (error) setError('');
  };

  const price = Number(form.price) || 0;
  const discount = Number(form.discount) || 0;
  const finalPrice = priceAfterDiscount(price, Math.min(90, Math.max(0, discount)));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.categoryId) return setError('Create a category first from the Categories page.');
    if (!form.title.trim()) return setError('Title is required.');
    if (price <= 0) return setError('Price must be greater than 0.');
    if (discount < 0 || discount > 90) return setError('Discount must be between 0 and 90.');

    setIsSaving(true);
    try {
      const payload = {
        ...(existing ? { id: getId(existing), createdAt: existing.createdAt } : {}),
        categoryId: form.categoryId,
        title: form.title.trim(),
        description: form.description.trim(),
        features: form.features
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        price,
        discount,
        image: form.image,
      };
      await actions.saveProduct(payload);
      navigate(adminRoute('products'));
    } catch (err) {
      setError(err?.message || 'Failed to save product.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <PageHeader title={existing ? 'Edit product' : 'Add product'} />

      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className={`${card} space-y-5 p-5 sm:p-6`}>
          <Field label="Category">
            <select
              className={inputClass}
              value={form.categoryId}
              disabled={isSaving}
              onChange={set('categoryId')}
            >
              {!categories.length && <option value="">No categories yet</option>}
              {categories.map((c) => {
                const catId = String(getId(c));
                return (
                  <option key={catId} value={catId}>
                    {c.name}
                  </option>
                );
              })}
            </select>
          </Field>

          <Field label="Title">
            <input
              className={inputClass}
              value={form.title}
              disabled={isSaving}
              onChange={set('title')}
              placeholder="e.g. Sony WH-1000XM5"
            />
          </Field>

          <Field label="Description">
            <textarea
              rows={5}
              className={inputClass}
              value={form.description}
              disabled={isSaving}
              onChange={set('description')}
              placeholder="Describe the product"
            />
          </Field>

          <Field label="Features" hint="One feature per line.">
            <textarea
              rows={6}
              className={inputClass}
              value={form.features}
              disabled={isSaving}
              onChange={set('features')}
              placeholder={'30-hour battery\nActive noise cancellation'}
            />
          </Field>
        </div>

        <div className={`${card} h-fit space-y-5 p-5 sm:p-6`}>
          <Field label="Price (BDT)">
            <input
              type="number"
              min="0"
              className={inputClass}
              value={form.price}
              disabled={isSaving}
              onChange={set('price')}
            />
          </Field>

          <Field label="Discount (%)" hint="Leave 0 for no discount (max 90%).">
            <input
              type="number"
              min="0"
              max="90"
              className={inputClass}
              value={form.discount}
              disabled={isSaving}
              onChange={set('discount')}
            />
          </Field>

          <div className="rounded-xl bg-slate-50 p-4 text-sm">
            <p className="text-slate-500">Customer price</p>
            <p className="text-2xl font-bold text-slate-900">{money(finalPrice)}</p>
          </div>

          <Field label="Product image">
            <ImageInput
              value={form.image}
              onChange={(image) => {
                setForm((f) => ({ ...f, image }));
                if (error) setError('');
              }}
            />
          </Field>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button type="submit" disabled={isSaving} className={`${btnPrimary} flex-1`}>
              {isSaving ? 'Saving...' : existing ? 'Save changes' : 'Add product'}
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => navigate(adminRoute('products'))}
              className={btnGhost}
            >
              Cancel
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
