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
      className="group flex min-h-[210px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-4 text-center transition hover:border-blue-500 hover:shadow-xl hover:shadow-blue-900/10 sm:min-h-[280px] sm:gap-4 sm:p-6"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 to-indigo-700 text-white shadow-lg shadow-blue-700/30 transition group-hover:scale-110 sm:size-14">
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
  const emptyCount = Math.max(0, SLOTS - latest.length);

  return (
    <section className="mt-10 sm:mt-14">
      <div className="mb-5 flex items-center justify-between gap-4 sm:mb-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-700 to-indigo-700 text-white shadow-md shadow-blue-700/25 sm:size-11">
            <CategoryIcon name={category.name} className="size-5" />
          </span>
          <h2 className="truncate text-xl font-bold text-slate-900 sm:text-3xl">
            {category.name}
          </h2>
        </div>
        <Link
          to={to}
          className="shrink-0 whitespace-nowrap text-sm font-semibold text-blue-700 transition hover:underline"
        >
          View all
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {latest.map((p, idx) => (
          <ProductCard
            key={getId(p) ?? `product-${idx}`}
            product={p}
            onView={onView}
            onAddToCart={onAddToCart}
          />
        ))}

        {Array.from({ length: emptyCount }, (_, i) => (
          <EmptySlot key={`empty-${i}`} to={to} categoryName={category.name} />
        ))}

        <ExploreCard to={to} count={safeProducts.length} />
      </div>
    </section>
  );
}
