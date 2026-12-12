// src/pages/CategoryPage.jsx
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import {
  getId,
  getProductCategoryId,
  money,
  priceAfterDiscount,
  toTimestamp,
} from '../utils/format';
import { ChevronDownIcon } from '../components/Icons';
import ProductCard from '../components/ProductCard';
import ProductDetailModal from '../components/ProductDetailModal';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'az', label: 'Name: A to Z' },
  { value: 'za', label: 'Name: Z to A' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'latest', label: 'Latest' },
  { value: 'oldest', label: 'Oldest' },
];

const rangeInput =
  'pointer-events-none absolute inset-0 h-2 w-full appearance-none bg-transparent outline-none disabled:pointer-events-none ' +
  '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:-mt-[6px] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-orange-500 [&::-webkit-slider-thumb]:shadow-md ' +
  '[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-orange-500';

function FilterPanel({ bounds, lo, hi, onMin, onMax, onlySale, onSaleOnly, onReset }) {
  const span = Math.max(bounds.max - bounds.min, 1);
  const pct = (v) => Math.min(100, Math.max(0, ((v - bounds.min) / span) * 100));

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">Price range</h3>
        <div className="relative mt-5 h-2 rounded-full bg-slate-200">
          <div
            className="absolute inset-y-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500"
            style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }}
          />
          <input
            type="range"
            aria-label="Minimum price"
            min={bounds.min}
            max={bounds.max}
            step={100}
            value={lo}
            onChange={(e) => onMin(Number(e.target.value))}
            className={rangeInput}
            style={{ zIndex: lo > bounds.max - span / 2 ? 5 : 3 }}
          />
          <input
            type="range"
            aria-label="Maximum price"
            min={bounds.min}
            max={bounds.max}
            step={100}
            value={hi}
            onChange={(e) => onMax(Number(e.target.value))}
            className={rangeInput}
            style={{ zIndex: 4 }}
          />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-slate-500">Min (৳)</span>
            <input
              type="number"
              min={bounds.min}
              max={hi}
              value={lo}
              onChange={(e) => onMin(Number(e.target.value) || 0)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-semibold text-slate-800 outline-none focus:border-blue-700"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-500">Max (৳)</span>
            <input
              type="number"
              min={lo}
              max={bounds.max}
              value={hi}
              onChange={(e) => onMax(Number(e.target.value) || 0)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-semibold text-slate-800 outline-none focus:border-blue-700"
            />
          </label>
        </div>
        <div className="mt-3 flex justify-between text-xs font-semibold text-slate-600">
          <span>{money(lo)}</span>
          <span>{money(hi)}</span>
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          checked={onlySale}
          onChange={(e) => onSaleOnly(e.target.checked)}
          className="size-4 cursor-pointer accent-blue-700"
        />
        On sale only
      </label>

      <button
        type="button"
        onClick={onReset}
        className="w-full cursor-pointer rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-700 hover:text-blue-700"
      >
        Reset filters
      </button>
    </div>
  );
}

export default function CategoryPage() {
  const { categoryId } = useParams();
  const { categories = [], products = [] } = useStore();
  const { addToCart } = useCart();

  const category = useMemo(
    () => categories.find((c) => String(getId(c)) === String(categoryId)),
    [categories, categoryId]
  );

  const items = useMemo(
    () => products.filter((p) => String(getProductCategoryId(p) ?? '') === String(categoryId)),
    [products, categoryId]
  );

  const prices = useMemo(() => items.map(priceAfterDiscount), [items]);

  const DEFAULT_MAX_PRICE = 100000;

  const bounds = useMemo(
    () => ({
      min: 0,
      max: prices.length ? Math.max(DEFAULT_MAX_PRICE, Math.ceil(Math.max(...prices))) : DEFAULT_MAX_PRICE,
    }),
    [prices]
  );

  const [range, setRange] = useState(null);
  const [onlySale, setOnlySale] = useState(false);
  const [sort, setSort] = useState('featured');
  const [selected, setSelected] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    setRange(null);
    setOnlySale(false);
    setSort('featured');
    setSelected(null);
  }, [categoryId]);

  const [rawLo, rawHi] = range ?? [bounds.min, bounds.max];
  const parsedLo = Number.isFinite(Number(rawLo)) ? Number(rawLo) : bounds.min;
  const parsedHi = Number.isFinite(Number(rawHi)) ? Number(rawHi) : bounds.max;
  const lo = Math.min(Math.max(parsedLo, bounds.min), bounds.max);
  const hi = Math.max(Math.min(parsedHi, bounds.max), lo);

  const visible = useMemo(() => {
    const list = items.filter((p) => {
      const final = priceAfterDiscount(p);
      const discount = Number(p?.discount) || 0;
      return final >= lo && final <= hi && (!onlySale || discount > 0);
    });

    const byName = (a, b) =>
      String(a?.title ?? '').localeCompare(String(b?.title ?? ''));
    const byDate = (a, b) => toTimestamp(a?.createdAt) - toTimestamp(b?.createdAt);

    const sorters = {
      featured: null,
      az: byName,
      za: (a, b) => byName(b, a),
      'price-asc': (a, b) => priceAfterDiscount(a) - priceAfterDiscount(b),
      'price-desc': (a, b) => priceAfterDiscount(b) - priceAfterDiscount(a),
      latest: (a, b) => byDate(b, a),
      oldest: byDate,
    };

    return sorters[sort] ? [...list].sort(sorters[sort]) : list;
  }, [items, lo, hi, onlySale, sort]);

  if (!category) return <Navigate to="/" replace />;

  const setMin = (v) => setRange([Math.min(v, hi), hi]);
  const setMax = (v) => setRange([lo, Math.max(v, lo)]);
  const reset = () => {
    setRange(null);
    setOnlySale(false);
  };

  return (
    <div>
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-slate-500">
        <Link to="/" className="transition hover:text-blue-700">
          Home
        </Link>
        <span>/</span>
        <span className="font-semibold text-slate-900">{category.name}</span>
      </nav>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{category.name}</h1>
          <p className="text-sm text-slate-500">
            {visible.length} of {items.length} products
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="h-11 shrink-0 cursor-pointer rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm lg:hidden"
          >
            {showFilters ? 'Hide filters' : 'Filters'}
          </button>

          <label className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium text-slate-600 sm:flex-none">
            <span className="shrink-0">Sort by</span>
            <div className="group relative min-w-0 flex-1 sm:w-56 sm:flex-none">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-slate-300 bg-white py-0 pl-3 pr-10 text-sm font-medium text-slate-700 shadow-sm outline-none transition hover:border-slate-400 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500 transition group-focus-within:text-blue-700" />
            </div>
          </label>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside
          className={`${
            showFilters ? 'block' : 'hidden'
          } h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-40 lg:block`}
        >
          <FilterPanel
            bounds={bounds}
            lo={lo}
            hi={hi}
            onMin={setMin}
            onMax={setMax}
            onlySale={onlySale}
            onSaleOnly={setOnlySale}
            onReset={reset}
          />
        </aside>

        <section>
          {visible.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
              {visible.map((p, idx) => (
                <ProductCard
                  key={getId(p) ?? `cat-prod-${idx}`}
                  product={p}
                  onView={setSelected}
                  onAddToCart={addToCart}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="font-semibold text-slate-900">
                {items.length
                  ? 'No products match these filters.'
                  : 'No products in this category yet.'}
              </p>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={reset}
                  className="mt-4 cursor-pointer text-sm font-semibold text-blue-700 hover:underline"
                >
                  Reset filters
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      <ProductDetailModal
        product={selected}
        categoryName={category.name}
        onClose={() => setSelected(null)}
        onAddToCart={addToCart}
      />
    </div>
  );
}