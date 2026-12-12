// src/context/CartContext.jsx
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
    async (product) => {
      if (!isLoggedIn) {
        navigate('/login');
        return;
      }
      const productId = getId(product);
      if (!productId) return;
      const next = await cartApi.addCartItem(productId, 1);
      setCart(next);
    },
    [isLoggedIn, navigate]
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

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};
