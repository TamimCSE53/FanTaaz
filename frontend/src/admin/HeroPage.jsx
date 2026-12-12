// src/admin/HeroPage.jsx
import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { heroGradients } from '../data/seed';
import { getId } from '../utils/format';
import { Field, ImageInput, PageHeader, btnDanger, btnGhost, btnPrimary, card, inputClass } from './AdminUI';

const defaultGradient = heroGradients?.[0]?.value ?? 'from-blue-700 to-indigo-900';

const emptySlide = () => ({
  eyebrow: '',
  title: '',
  subtitle: '',
  cta: '',
  categoryId: '',
  image: '',
  gradient: defaultGradient,
});

export default function HeroPage() {
  const { heroSlides, categories, actions } = useStore();
  const [form, setForm] = useState(emptySlide);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (error) setError('');
  };

  const startEdit = (slide) => {
    const slideId = getId(slide);
    setEditingId(slideId);
    setForm({
      id: slideId,
      eyebrow: slide.eyebrow ?? '',
      title: slide.title ?? '',
      subtitle: slide.subtitle ?? '',
      cta: slide.cta ?? '',
      categoryId: slide.categoryId ?? '',
      image: slide.image ?? '',
      gradient: slide.gradient ?? defaultGradient,
    });
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptySlide());
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      setError('Title is required.');
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      await actions.saveSlide({
        ...form,
        ...(editingId ? { id: editingId } : {}),
        title: trimmedTitle,
        eyebrow: form.eyebrow.trim(),
        subtitle: form.subtitle.trim(),
        cta: form.cta.trim(),
        categoryId: form.categoryId || null,
      });
      setEditingId(null);
      setForm(emptySlide());
    } catch (err) {
      setError(err?.message || (editingId ? 'Failed to update slide.' : 'Failed to add slide.'));
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this slide?')) return;
    setError('');
    setDeletingId(id);
    try {
      await actions.deleteSlide(id);
      if (String(editingId) === String(id)) {
        cancelEdit();
      }
    } catch (err) {
      setError(err?.message || 'Failed to delete slide.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Hero carousel"
        subtitle="Slides shown on the home page. They play in the order listed."
      />

      <form onSubmit={submit} className={`${card} grid gap-5 p-6 md:grid-cols-2`}>
        <Field label="Eyebrow label" hint="Small tag above the title, e.g. Mega Sale">
          <input
            className={inputClass}
            value={form.eyebrow}
            disabled={isSaving}
            onChange={set('eyebrow')}
          />
        </Field>

        <Field label="Title">
          <input
            className={inputClass}
            value={form.title}
            disabled={isSaving}
            onChange={set('title')}
          />
        </Field>

        <Field label="Subtitle" className="md:col-span-2">
          <textarea
            rows={2}
            className={inputClass}
            value={form.subtitle}
            disabled={isSaving}
            onChange={set('subtitle')}
          />
        </Field>

        <Field label="Button text">
          <input
            className={inputClass}
            value={form.cta}
            disabled={isSaving}
            placeholder="Shop Now"
            onChange={set('cta')}
          />
        </Field>

        <Field label="Button links to category">
          <select
            className={inputClass}
            value={form.categoryId}
            disabled={isSaving}
            onChange={set('categoryId')}
          >
            <option value="">No link</option>
            {categories.map((c) => {
              const catId = getId(c);
              return (
                <option key={catId} value={catId}>
                  {c.name}
                </option>
              );
            })}
          </select>
        </Field>

        <Field label="Background color">
          <select
            className={inputClass}
            value={form.gradient}
            disabled={isSaving}
            onChange={set('gradient')}
          >
            {heroGradients.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Photo (optional)" hint="Photos work best at 1600px wide or more.">
          <ImageInput
            value={form.image}
            onChange={(image) => setForm((f) => ({ ...f, image }))}
          />
        </Field>

        <div className="flex flex-wrap items-center gap-3 md:col-span-2">
          <button type="submit" disabled={isSaving} className={btnPrimary}>
            {isSaving
              ? editingId
                ? 'Saving...'
                : 'Adding...'
              : editingId
                ? 'Save changes'
                : 'Add slide'}
          </button>
          {editingId && (
            <button type="button" disabled={isSaving} onClick={cancelEdit} className={btnGhost}>
              Cancel
            </button>
          )}
          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
        </div>
      </form>

      <h2 className="mb-4 mt-10 text-lg font-bold text-slate-900">Current slides</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        {heroSlides.map((s) => {
          const slideId = getId(s);
          const isDeleting = deletingId === slideId;
          const isEditing = String(editingId) === String(slideId);
          return (
            <div
              key={slideId}
              className={`${card} overflow-hidden ${isEditing ? 'ring-2 ring-blue-700' : ''}`}
            >
              <div className={`relative h-40 bg-gradient-to-br ${s.gradient ?? defaultGradient}`}>
                {s.image && (
                  <img
                    src={s.image}
                    alt={s.title || 'Hero slide'}
                    className="absolute inset-0 size-full object-cover"
                  />
                )}
              </div>
              <div className="flex items-start justify-between gap-4 p-5">
                <div className="min-w-0">
                  {s.eyebrow && (
                    <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                      {s.eyebrow}
                    </p>
                  )}
                  <p className="truncate font-semibold text-slate-900">{s.title}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={isDeleting || isSaving}
                    onClick={() => startEdit(s)}
                    className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:border-blue-700 hover:text-blue-700 disabled:opacity-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => remove(slideId)}
                    className={btnDanger}
                  >
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {!heroSlides.length && (
          <p className="text-sm text-slate-500 sm:col-span-2">
            No slides yet. The home page will show no carousel.
          </p>
        )}
      </div>
    </>
  );
}