// src/components/CategoryShowcase.jsx
import { Link } from 'react-router-dom';
import { getId, toTimestamp } from '../utils/format';
import ProductCard from './ProductCard';
import CategoryIcon from './CategoryIcon';

const SLOTS = 3; // product boxes per row, plus 1 "Explore more" box = 4 total

function ExploreCard({ to, count }) {
  const noun = count === 1 ? 'product' : 'products';
  return (
    <Link
      to={to}
      className="group flex min-h-[210px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-orange-200 bg-gradient-to-br from-orange-50/70 to-amber-50/70 p-4 text-center transition hover:border-orange-400 hover:shadow-lg hover:shadow-orange-900/5 sm:min-h-[280px] sm:gap-4 sm:p-6"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25 transition group-hover:scale-110 sm:size-14">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5 sm:size-6"
          aria-hidden="true"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
      <div>
        <p className="text-base font-bold text-slate-900 sm:text-lg">Explore more</p>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          {count} {noun}
        </p>
      </div>
    </Link>
  );
}

function EmptySlot({ to, categoryName }) {
  return (
    <Link
      to={to}
      className="flex min-h-[210px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center transition hover:border-blue-300 sm:min-h-[280px] sm:gap-3 sm:p-6"
    >
      <span className="text-sm font-semibold text-slate-500">Coming soon</span>
      <span className="text-xs text-slate-400">
        New {categoryName} products will appear here
      </span>
    </Link>
  );
}

export default function CategoryShowcase({
  category,
  products = [],
  onView,
  onAddToCart,
}) {
  const categoryId = getId(category);
  if (!category || !categoryId) return null;

  const safeProducts = Array.isArray(products) ? products : [];
  const latest = [...safeProducts]
    .sort((a, b) => toTimestamp(b?.createdAt) - toTimestamp(a?.createdAt))
    .slice(0, SLOTS);

  const to = `/category/${categoryId}`;

  return (
    <section className="mt-10 sm:mt-14">
      <div className="mb-5 flex items-center justify-between gap-4 sm:mb-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-orange-400 shadow-sm sm:size-11">
            <CategoryIcon name={category.name} className="size-5" />
          </span>
          <div>
            <h2 className="truncate text-xl font-extrabold text-slate-900 sm:text-2xl">
              {category.name}
            </h2>
            <p className="text-xs text-slate-500">{safeProducts.length} available items</p>
          </div>
        </div>
        <Link
          to={to}
          className="shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 transition hover:border-orange-300 hover:text-orange-600 sm:text-sm"
        >
          View all →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {latest.map((p, idx) => (
          <ProductCard
            key={getId(p) ?? `product-${idx}`}
            product={p}
            onView={onView}
            onAddToCart={onAddToCart}
          />
        ))}

        {safeProducts.length === 0 && <EmptySlot to={to} categoryName={category.name} />}

        <ExploreCard to={to} count={safeProducts.length} />
      </div>
    </section>
  );
}
