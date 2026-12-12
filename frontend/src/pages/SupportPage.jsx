// src/pages/SupportPage.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { trackOrder } from '../api/orders';
import { FREE_SHIPPING_OVER, SHIPPING_FEE } from '../context/CartContext';
import { money } from '../utils/format';

const PAGES = {
  returns: {
    title: 'Returns & Refunds',
    subtitle: 'Simple 7-day return policy on eligible items.',
    items: [
      'Request a return within 7 days of delivery for unused items in original packaging.',
      'Defective or damaged products are eligible for a full replacement or refund.',
      'Refunds are processed back to your original payment method within 3–5 business days.',
    ],
  },
  shipping: {
    title: 'Shipping Information',
    subtitle: 'Fast nationwide delivery from Dhaka.',
    items: [
      `Free express shipping on all orders over ${money(FREE_SHIPPING_OVER)}.`,
      `Standard flat-rate delivery is ${money(SHIPPING_FEE)} for orders under ${money(FREE_SHIPPING_OVER)}.`,
      'Orders placed before 4 PM ship the same business day.',
    ],
  },
  faq: {
    title: 'Frequently Asked Questions',
    subtitle: 'Quick answers about orders, payments, and warranty.',
    items: [
      'Payment options: Cash on Delivery, Visa/Mastercard, and bKash.',
      'Order verification: Log in with your email and 6-digit verification code to manage your cart and checkout.',
      'Need help? Reach us at support@wasirexpress.com.',
    ],
  },
};

export default function SupportPage({ topic }) {
  const [orderQuery, setOrderQuery] = useState('');
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [match, setMatch] = useState(null);

  if (topic === 'track') {
    const handleTrack = async (e) => {
      e.preventDefault();
      const clean = orderQuery.trim();
      if (!clean || loading) return;
      setLoading(true);
      setSearched(false);
      try {
        const order = await trackOrder(clean);
        setMatch(order);
      } catch {
        setMatch(null);
      } finally {
        setLoading(false);
        setSearched(true);
      }
    };

    return (
      <div className="mx-auto max-w-2xl pb-10">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/" className="transition hover:text-blue-700">Home</Link>
          <span>/</span>
          <span className="font-semibold text-slate-900">Track Order</span>
        </nav>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Track your order</h1>
          <p className="mt-1 text-sm text-slate-500">
            Enter your order ID (for example, WE-...) from checkout confirmation.
          </p>

          <form
            onSubmit={handleTrack}
            className="mt-6 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={orderQuery}
              onChange={(e) => {
                setOrderQuery(e.target.value);
                if (searched) setSearched(false);
              }}
              placeholder="Enter order ID"
              disabled={loading}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
            />
            <button
              type="submit"
              disabled={!orderQuery.trim() || loading}
              className="shrink-0 cursor-pointer rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Searching...' : 'Track order'}
            </button>
          </form>

          {searched && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              {match ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      {match.orderNumber ?? match.id}
                    </span>
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-blue-700">
                      {match.status || 'processing'}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    Total: <span className="font-semibold text-slate-900">{money(match.total)}</span>
                    {' · '}
                    {match.itemCount ?? 0} item(s)
                  </p>
                </div>
              ) : (
                <p className="text-slate-600">
                  No order found with ID “{orderQuery.trim()}”.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  const content = PAGES[topic] ?? PAGES.faq;

  return (
    <div className="mx-auto max-w-2xl pb-10">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-slate-500">
        <Link to="/" className="transition hover:text-blue-700">Home</Link>
        <span>/</span>
        <span className="font-semibold text-slate-900">{content.title}</span>
      </nav>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{content.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{content.subtitle}</p>
        <ul className="mt-6 space-y-3 text-sm leading-relaxed text-slate-700">
          {content.items.map((item) => (
            <li key={item} className="flex gap-3">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-700" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
