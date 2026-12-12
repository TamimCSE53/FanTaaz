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

export default function ProductCard({ product, onView, onAddToCart }) {
  if (!product) return null;

  const { title, image, price, discount = 0 } = product;
  const numericDiscount = Number(discount) || 0;
  const finalPrice = priceAfterDiscount(product);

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
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
    >
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 to-slate-100 p-4 sm:p-6">
        {image ? (
          <img
            src={image}
            alt={title || 'Product'}
            loading="lazy"
            className="size-full object-contain transition duration-500 group-hover:scale-105"
          />
        ) : (
          <PlaceholderIcon />
        )}
        {numericDiscount > 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white shadow-md shadow-rose-600/30 sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-xs">
            -{numericDiscount}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:gap-3 sm:p-4">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-slate-900 sm:min-h-[2.75rem] sm:text-base">
          {title}
        </h3>

        <div className="mt-auto flex items-end justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 flex-col">
            <span className="text-base font-bold text-slate-900 sm:text-xl">
              {money(finalPrice)}
            </span>
            {numericDiscount > 0 && (
              <span className="text-xs text-slate-400 line-through">{money(price)}</span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart?.(product);
            }}
            aria-label={`Add ${title || 'product'} to cart`}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-md shadow-blue-700/25 transition hover:scale-105 hover:from-blue-800 hover:to-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:scale-95 sm:size-11"
          >
            <CartIcon className="size-4 sm:size-5" />
          </button>
        </div>
      </div>
    </article>
  );
}
