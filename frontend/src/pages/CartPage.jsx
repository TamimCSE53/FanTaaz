// src/pages/CartPage.jsx
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart, FREE_SHIPPING_OVER, MAX_QTY } from '../context/CartContext';
import { getId, money, priceAfterDiscount } from '../utils/format';

function CartRow({ item, onQty, onRemove }) {
  const { product, qty } = item;
  const productId = getId(product);
  const unit = priceAfterDiscount(product);
  const discount = Number(product?.discount) || 0;

  return (
    <li className="flex gap-3 p-4 sm:gap-6 sm:p-5">
      <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 sm:size-28">
        {product?.image ? (
          <img
            src={product.image}
            alt={product.title || 'Product'}
            className="size-full object-contain p-2"
          />
        ) : (
          <span className="text-xs text-slate-400">No image</span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="line-clamp-2 font-semibold text-slate-900">{product?.title}</h3>
            <p className="mt-1 text-sm text-slate-500">
              {money(unit)} each
              {discount > 0 && (
                <span className="ml-2 text-slate-400 line-through">
                  {money(product.price)}
                </span>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onRemove(productId)}
            aria-label={`Remove ${product?.title || 'item'} from cart`}
            className="shrink-0 cursor-pointer rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
            </svg>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center overflow-hidden rounded-xl border border-slate-300">
            <button
              type="button"
              onClick={() => onQty(productId, qty - 1)}
              disabled={qty <= 1}
              aria-label="Decrease quantity"
              className="size-9 cursor-pointer text-lg font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              −
            </button>
            <span className="w-10 text-center text-sm font-semibold tabular-nums" aria-live="polite">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => onQty(productId, qty + 1)}
              disabled={qty >= MAX_QTY}
              aria-label="Increase quantity"
              className="size-9 cursor-pointer text-lg font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              +
            </button>
          </div>

          <p className="text-lg font-bold text-slate-900">{money(unit * qty)}</p>
        </div>
      </div>
    </li>
  );
}

export default function CartPage() {
  const { isLoggedIn, loading } = useAuth();
  const {
    items,
    count,
    subtotal,
    savings,
    shipping,
    total,
    setQty,
    removeItem,
    clearCart,
  } = useCart();
  const [confirmClear, setConfirmClear] = useState(false);

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-500">
        Loading cart...
      </div>
    );
  }

  if (!isLoggedIn) return <Navigate to="/login" replace />;

  if (!items.length) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-slate-500">
          Browse our categories and add something you like.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800"
        >
          Continue shopping
        </Link>
      </div>
    );
  }

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_OVER - subtotal);

  return (
    <div className="pb-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Shopping cart</h1>
          <p className="mt-1 text-sm text-slate-500">
            {count} item{count === 1 ? '' : 's'} in your cart
          </p>
        </div>

        {confirmClear ? (
          <div className="flex items-center gap-3 text-sm">
            <button
              type="button"
              onClick={() => {
                clearCart();
                setConfirmClear(false);
              }}
              className="cursor-pointer font-semibold text-rose-600 hover:underline"
            >
              Confirm clear
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="cursor-pointer font-medium text-slate-500 hover:text-slate-700"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="cursor-pointer text-sm font-semibold text-rose-600 transition hover:underline"
          >
            Clear cart
          </button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <ul className="divide-y divide-slate-100">
            {items.map((item, idx) => (
              <CartRow
                key={getId(item.product) ?? `cart-item-${idx}`}
                item={item}
                onQty={setQty}
                onRemove={removeItem}
              />
            ))}
          </ul>
        </section>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-44">
          <h2 className="text-lg font-bold text-slate-900">Order summary</h2>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <dt>Subtotal</dt>
              <dd className="font-medium text-slate-900">{money(subtotal)}</dd>
            </div>
            {savings > 0 && (
              <div className="flex justify-between text-emerald-600">
                <dt>You save</dt>
                <dd className="font-medium">−{money(savings)}</dd>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <dt>Shipping</dt>
              <dd className="font-medium text-slate-900">
                {shipping === 0 ? 'Free' : money(shipping)}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex justify-between border-t border-slate-200 pt-5">
            <span className="font-semibold text-slate-900">Total</span>
            <span className="text-2xl font-extrabold text-slate-900">{money(total)}</span>
          </div>

          {shipping > 0 && (
            <p className="mt-3 text-xs text-slate-500">
              Add {money(remainingForFreeShipping)} more for free shipping.
            </p>
          )}

          <Link
            to="/checkout"
            className="mt-6 block rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 py-3.5 text-center text-sm font-semibold text-white shadow-lg shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800"
          >
            Proceed to payment
          </Link>

          <Link
            to="/"
            className="mt-3 block text-center text-sm font-semibold text-blue-700 hover:underline"
          >
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}