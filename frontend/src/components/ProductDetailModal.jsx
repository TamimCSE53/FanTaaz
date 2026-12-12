// src/components/ProductDetailModal.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { MAX_CART_QTY, money, priceAfterDiscount } from '../utils/format';
import { CloseIcon } from './Icons';

export default function ProductDetailModal({ product, categoryName, onClose, onAddToCart }) {
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    setQty(1);
    setBuying(false);
  }, [product]);

  useEffect(() => {
    if (!product) return undefined;

    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };

    const previousOverflow = document.body.style.overflow;
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [product, onClose]);

  const discount = Number(product?.discount) || 0;
  const finalPrice = product ? priceAfterDiscount(product) : 0;
  const savings = discount > 0 && product ? Math.max(0, (Number(product.price) || 0) - finalPrice) : 0;
  const hasStockField = typeof product?.stock === 'number';
  const stockCount = hasStockField ? product.stock : MAX_CART_QTY;
  const outOfStock = hasStockField && stockCount <= 0;
  const maxSelectable = Math.max(1, Math.min(stockCount || MAX_CART_QTY, MAX_CART_QTY));

  const handleBuyNow = async () => {
    if (!product || outOfStock || buying) return;
    setBuying(true);
    try {
      const ok = await onAddToCart?.(product, qty, { silent: true });
      if (ok) {
        onClose?.();
        navigate('/checkout');
      }
    } finally {
      setBuying(false);
    }
  };

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          onClick={() => onClose?.()}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/65 p-3 backdrop-blur-sm sm:p-4"
        >
          <motion.article
            role="dialog"
            aria-modal="true"
            aria-label={product.title || 'Product details'}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-y-auto rounded-3xl bg-white shadow-2xl md:grid md:grid-cols-2 md:overflow-hidden"
          >
            <button
              type="button"
              onClick={() => onClose?.()}
              aria-label="Close modal"
              className="absolute right-4 top-4 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/95 text-slate-700 shadow transition hover:bg-slate-100"
            >
              <CloseIcon className="size-4" />
            </button>

            <div className="relative flex h-56 shrink-0 items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-6 sm:h-72 sm:p-8 md:h-auto md:min-h-80">
              {product.image ? (
                <img
                  src={product.image}
                  alt={product.title || 'Product'}
                  className="max-h-full w-auto object-contain md:max-h-80"
                />
              ) : (
                <span className="text-sm text-slate-400">No image</span>
              )}
              {discount > 0 && (
                <span className="absolute left-5 top-5 rounded-full bg-gradient-to-r from-rose-600 to-orange-500 px-3 py-1 text-xs font-bold text-white shadow">
                  -{discount}% OFF
                </span>
              )}
            </div>

            <div className="flex flex-col p-5 sm:p-8 md:overflow-y-auto">
              <div className="flex flex-wrap items-center gap-2">
                {categoryName && (
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                    {categoryName}
                  </span>
                )}
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    outOfStock
                      ? 'bg-rose-100 text-rose-700'
                      : hasStockField && stockCount <= 5
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {outOfStock
                    ? 'Out of stock'
                    : hasStockField
                      ? `In stock (${stockCount})`
                      : 'In stock'}
                </span>
              </div>

              <h2 className="mt-2.5 text-xl font-bold leading-tight text-slate-900 sm:text-2xl">
                {product.title}
              </h2>

              <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
                <span className="text-3xl font-extrabold text-slate-900">
                  {money(finalPrice)}
                </span>
                {discount > 0 && (
                  <>
                    <span className="text-base text-slate-400 line-through">
                      {money(product.price)}
                    </span>
                    {savings > 0 && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        Save {money(savings)}
                      </span>
                    )}
                  </>
                )}
              </div>

              {product.description && (
                <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {product.description}
                </p>
              )}

              {Array.isArray(product.features) && product.features.length > 0 && (
                <div className="mt-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Key Highlights
                  </h3>
                  <ul className="mt-2.5 space-y-1.5">
                    {product.features.map((f, idx) => (
                      <li key={`${f}-${idx}`} className="flex gap-2.5 text-sm text-slate-700">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-orange-500" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Quantity
                </span>
                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    disabled={qty <= 1 || outOfStock}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-base font-bold text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="w-9 text-center text-sm font-bold text-slate-900 tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    disabled={qty >= maxSelectable || outOfStock}
                    onClick={() => setQty((q) => Math.min(maxSelectable, q + 1))}
                    aria-label="Increase quantity"
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-base font-bold text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={outOfStock || buying}
                  onClick={() => onAddToCart?.(product, qty)}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 py-3.5 text-sm font-bold text-white shadow-md shadow-orange-500/25 transition hover:from-orange-600 hover:to-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {outOfStock ? 'Out of stock' : 'Add to Cart'}
                </button>
                <button
                  type="button"
                  disabled={outOfStock || buying}
                  onClick={handleBuyNow}
                  className="cursor-pointer rounded-xl bg-slate-900 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {buying ? 'Preparing...' : 'Buy Now'}
                </button>
              </div>

              <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                Free delivery on orders over <strong>৳5,000</strong> · Pay via Cash on Delivery,
                bKash, Card, or QR Pay.
              </div>
            </div>
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
