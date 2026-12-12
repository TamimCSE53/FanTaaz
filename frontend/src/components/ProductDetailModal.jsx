// src/components/ProductDetailModal.jsx
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { money, priceAfterDiscount } from '../utils/format';
import { CloseIcon } from './Icons';

export default function ProductDetailModal({ product, categoryName, onClose, onAddToCart }) {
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

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          onClick={() => onClose?.()}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm sm:p-4"
        >
          <motion.article
            role="dialog"
            aria-modal="true"
            aria-label={product.title || 'Product details'}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-y-auto rounded-3xl bg-white shadow-2xl md:grid md:grid-cols-2 md:overflow-hidden"
          >
            <button
              type="button"
              onClick={() => onClose?.()}
              aria-label="Close modal"
              className="absolute right-4 top-4 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/90 text-slate-700 shadow transition hover:bg-slate-100"
            >
              <CloseIcon className="size-4" />
            </button>

            <div className="flex h-56 shrink-0 items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-6 sm:h-72 sm:p-8 md:h-auto md:min-h-72">
              {product.image ? (
                <img
                  src={product.image}
                  alt={product.title || 'Product'}
                  className="max-h-full w-auto object-contain md:max-h-80"
                />
              ) : (
                <span className="text-sm text-slate-400">No image</span>
              )}
            </div>

            <div className="flex flex-col p-5 sm:p-8 md:overflow-y-auto">
              {categoryName && (
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
                  {categoryName}
                </p>
              )}
              <h2 className="mt-2 text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
                {product.title}
              </h2>

              <div className="mt-4 flex flex-wrap items-end gap-3">
                <span className="text-3xl font-extrabold text-slate-900">
                  {money(priceAfterDiscount(product))}
                </span>
                {discount > 0 && (
                  <>
                    <span className="text-lg text-slate-400 line-through">
                      {money(product.price)}
                    </span>
                    <span className="rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">
                      -{discount}%
                    </span>
                  </>
                )}
              </div>

              {product.description && (
                <p className="mt-5 leading-relaxed text-slate-600">{product.description}</p>
              )}

              {Array.isArray(product.features) && product.features.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                    Features
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {product.features.map((f, idx) => (
                      <li key={`${f}-${idx}`} className="flex gap-3 text-sm text-slate-700">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-700" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => onAddToCart?.(product)}
                  className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800"
                >
                  Add to cart
                </button>
              </div>
            </div>
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
