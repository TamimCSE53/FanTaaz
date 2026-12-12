// src/components/ProductCard.jsx
// One shared card for every product list. Click the card to open details.
import { money, priceAfterDiscount } from '../utils/format';
import { CartIcon } from './Icons';

function PlaceholderIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-10 text-slate-300 sm:size-12"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="M21 15l-5-5L5 21" />
    </svg>
  );
}

export default function ProductCard({ product, categoryName, onView, onAddToCart }) {
  if (!product) return null;

  const { title, image, price, discount = 0, stock } = product;
  const numericDiscount = Number(discount) || 0;
  const finalPrice = priceAfterDiscount(product);
  const savings = numericDiscount > 0 ? Math.max(0, (Number(price) || 0) - finalPrice) : 0;
  const hasStockField = typeof stock === 'number';
  const outOfStock = hasStockField && stock <= 0;
  const lowStock = hasStockField && stock > 0 && stock <= 5;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onView?.(product);
    }
  };

  return (
    <article
      tabIndex={0}
      onClick={() => onView?.(product)}
      onKeyDown={handleKeyDown}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-xl hover:shadow-slate-900/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
    >
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 to-slate-100/80 p-4 sm:p-5">
        {image ? (
          <img
            src={image}
            alt={title || 'Product'}
            loading="lazy"
            className={`size-full object-contain transition duration-500 group-hover:scale-105 ${
              outOfStock ? 'opacity-50 grayscale' : ''
            }`}
          />
        ) : (
          <PlaceholderIcon />
        )}

        {numericDiscount > 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-gradient-to-r from-rose-600 to-orange-500 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm sm:left-3 sm:top-3 sm:py-1 sm:text-xs">
            -{numericDiscount}%
          </span>
        )}

        {outOfStock ? (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white sm:right-3 sm:top-3">
            Out of stock
          </span>
        ) : lowStock ? (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 sm:right-3 sm:top-3">
            Only {stock} left
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-2.5 sm:p-4">
        {categoryName && (
          <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            {categoryName}
          </span>
        )}

        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-slate-900 transition group-hover:text-orange-600 sm:min-h-[2.75rem] sm:text-[15px]">
          {title}
        </h3>

        <div className="mt-auto flex items-end justify-between gap-2 pt-1 sm:gap-3">
          <div className="flex min-w-0 flex-col">
            <span className="text-base font-extrabold text-slate-900 sm:text-lg">
              {money(finalPrice)}
            </span>
            {numericDiscount > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-400 line-through">{money(price)}</span>
                {savings > 0 && (
                  <span className="font-semibold text-emerald-600">Save {money(savings)}</span>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart?.(product);
            }}
            aria-label={outOfStock ? `${title || 'Product'} is out of stock` : `Add ${title || 'product'} to cart`}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm shadow-orange-500/25 transition hover:scale-105 hover:from-orange-600 hover:to-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none sm:size-10"
          >
            <CartIcon className="size-4 sm:size-5" />
          </button>
        </div>
      </div>
    </article>
  );
}
