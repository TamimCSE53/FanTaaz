// src/context/CartContext.jsx
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import * as cartApi from '../api/cart';
import * as ordersApi from '../api/orders';
import { MAX_CART_QTY, getId } from '../utils/format';
import { useAuth } from './AuthContext';

export const FREE_SHIPPING_OVER = 5000;
export const SHIPPING_FEE = 60;
export const MAX_QTY = MAX_CART_QTY;

const EMPTY_CART = {
  items: [],
  count: 0,
  subtotal: 0,
  originalTotal: 0,
  savings: 0,
  shipping: 0,
  total: 0,
};

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const navigate = useNavigate();
  const { isLoggedIn, isAdmin } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!isLoggedIn || isAdmin) {
      setCart(EMPTY_CART);
      return undefined;
    }

    let active = true;
    cartApi
      .getCart()
      .then((next) => {
        if (active) setCart(next);
      })
      .catch(() => {
        if (active) setCart(EMPTY_CART);
      });

    return () => {
      active = false;
    };
  }, [isLoggedIn, isAdmin]);

  const addToCart = useCallback(
    async (product, qty = 1, { silent = false } = {}) => {
      if (!isLoggedIn) {
        navigate('/login');
        return false;
      }
      if (isAdmin) {
        setToast({
          id: Date.now(),
          kind: 'error',
          title: 'Sign in with a customer account to add items to cart.',
        });
        return false;
      }
      const productId = getId(product);
      if (!productId) return false;
      const safeQty = Math.min(Math.max(Math.round(Number(qty) || 1), 1), MAX_QTY);
      try {
        const next = await cartApi.addCartItem(productId, safeQty);
        setCart(next);
        if (!silent) {
          setToast({
            id: Date.now(),
            kind: 'success',
            title: safeQty > 1 ? `${product?.title || 'Product'} (×${safeQty})` : product?.title || 'Product',
          });
        }
        return true;
      } catch (err) {
        setToast({
          id: Date.now(),
          kind: 'error',
          title: err?.message || 'Unable to add item to cart.',
        });
        return false;
      }
    },
    [isLoggedIn, isAdmin, navigate]
  );

  const setQty = useCallback(async (productId, qty) => {
    if (!productId) return;
    const clamped = Math.min(Math.max(Number(qty) || 0, 0), MAX_QTY);
    const next = await cartApi.setCartQty(productId, clamped);
    setCart(next);
  }, []);

  const removeItem = useCallback(async (productId) => {
    if (!productId) return;
    const next = await cartApi.removeCartItem(productId);
    setCart(next);
  }, []);

  const clearCart = useCallback(async () => {
    const next = await cartApi.clearCart();
    setCart(next);
  }, []);

  const checkout = useCallback(
    async ({ shippingAddress, paymentMethod, paidAmount, paymentRef } = {}) => {
      if (!isLoggedIn) {
        navigate('/login');
        return null;
      }
      if (!cart.items.length) {
        throw new Error('Your cart is empty.');
      }

      const order = await ordersApi.placeOrder({
        shippingAddress,
        paymentMethod,
        paidAmount,
        paymentRef,
      });
      setCart(EMPTY_CART);
      return order;
    },
    [isLoggedIn, cart.items.length, navigate]
  );

  const value = useMemo(
    () => ({
      ...cart,
      addToCart,
      setQty,
      removeItem,
      clearCart,
      checkout,
    }),
    [cart, addToCart, setQty, removeItem, clearCart, checkout]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-5 right-5 z-[110] flex w-[calc(100vw-2.5rem)] max-w-sm items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl shadow-slate-900/15"
          >
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                toast.kind === 'error'
                  ? 'bg-rose-100 text-rose-600'
                  : 'bg-emerald-100 text-emerald-600'
              }`}
            >
              {toast.kind === 'error' ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="size-4" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="size-4" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900">
                {toast.kind === 'error' ? 'Cart notice' : 'Added to cart'}
              </p>
              <p className="truncate text-xs text-slate-600">{toast.title}</p>
            </div>

            {toast.kind !== 'error' && (
              <Link
                to="/cart"
                onClick={() => setToast(null)}
                className="shrink-0 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-600 transition hover:bg-orange-100"
              >
                View cart
              </Link>
            )}

            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="shrink-0 cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};
