// src/admin/AdminUI.jsx
import { useId, useState } from 'react';
import { uploadImage } from '../api/catalog';

export const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 disabled:bg-slate-100 disabled:text-slate-500';

export const btnPrimary =
  'inline-flex cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800 disabled:cursor-not-allowed disabled:opacity-50';

export const btnGhost =
  'inline-flex cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-700 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50';

export const btnDanger =
  'cursor-pointer rounded-lg px-3 py-1.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50';

export const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm';

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Field({ label, hint, className = '', children }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && <div className="text-sm font-semibold text-slate-700">{label}</div>}
      {children}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

const MAX_FILE_BYTES = 2 * 1024 * 1024;

export function ImageInput({ value = '', onChange, onFileSelect }) {
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputId = useId();
  const safeValue = value ?? '';

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setError('Please choose a PNG, JPG, or WebP image.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError('Please choose an image under 2 MB.');
      return;
    }

    setError('');
    if (onFileSelect) {
      onFileSelect(file);
    }

    setUploading(true);
    try {
      const url = await uploadImage(file);
      onChange(url);
    } catch (err) {
      setError(err?.message || 'Failed to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleUrlChange = (e) => {
    setError('');
    onChange(e.target.value);
  };

  const handleRemove = () => {
    setError('');
    onChange('');
    if (onFileSelect) {
      onFileSelect(null);
    }
  };

  return (
    <div className="space-y-3">
      <input
        type="url"
        className={inputClass}
        placeholder="Image URL (optional)"
        value={safeValue.startsWith('data:') ? '' : safeValue}
        onChange={handleUrlChange}
      />

      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={fileInputId} className={btnGhost}>
          {uploading ? 'Uploading...' : 'Choose image'}
        </label>
        <input
          id={fileInputId}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={uploading}
          onChange={handleFile}
          className="sr-only"
        />
        <span className="text-xs text-slate-500">PNG, JPG, or WebP up to 2 MB</span>
      </div>

      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

      {safeValue && (
        <div className="flex items-center gap-4">
          <img
            src={safeValue}
            alt="Preview"
            className="h-28 w-28 rounded-xl border border-slate-200 bg-slate-100 object-contain p-2"
          />
          <button type="button" onClick={handleRemove} className={btnDanger}>
            Remove image
          </button>
        </div>
      )}
    </div>
  );
}