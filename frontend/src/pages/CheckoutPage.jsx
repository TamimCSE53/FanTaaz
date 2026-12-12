// src/pages/CheckoutPage.jsx
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import OrderPaymentBox from '../components/OrderPaymentBox';
import { useAuth } from '../context/AuthContext';
import { useCart, FREE_SHIPPING_OVER } from '../context/CartContext';
import { getId, money, priceAfterDiscount } from '../utils/format';

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20';

const PAYMENT_METHODS = [
  { id: 'cod', label: 'Cash on delivery', desc: 'Pay in cash when your order arrives.' },
  { id: 'card', label: 'Credit or debit card', desc: 'Visa, Mastercard, and other cards.' },
  { id: 'bkash', label: 'bKash', desc: 'Pay from your bKash mobile wallet.' },
  {
    id: 'qr',
    label: 'QR Code Pay',
    desc: 'Scan the QR code, enter your paid amount, and notify admin for verification.',
  },
];

function Section({ title, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-8">
      <h2 className="mb-5 text-lg font-bold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, className = '', children }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function OrderSuccess({ order, onOrderUpdated }) {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xl shadow-slate-900/5 sm:p-10">
      <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-8" aria-hidden="true">
          <path d="M5 13l4 4L19 7" />
        </svg>
      </span>
      <h1 className="mt-6 text-2xl font-bold text-slate-900">Order placed</h1>
      <p className="mt-2 text-sm text-slate-500">
        Thank you. Your order{' '}
        <span className="font-semibold text-slate-900">
          {order?.orderNumber ?? order?.id ?? order?._id}
        </span>{' '}
        is being processed.
      </p>
      <p className="mt-4 text-lg font-bold text-slate-900">
        Total: {money(order?.total)} ·{' '}
        <span className="text-sm font-semibold capitalize text-slate-600">
          Payment: {order?.paymentStatus || 'pending'}
        </span>
      </p>

      <div className="mt-4 text-left">
        <OrderPaymentBox order={order} onUpdated={onOrderUpdated} />
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          to="/profile"
          className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-700 hover:text-blue-700"
        >
          View in Profile
        </Link>
        <Link
          to="/"
          className="rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  const { isLoggedIn, loading, user } = useAuth();
  const { items, subtotal, savings, shipping, total, checkout } = useCart();

  const [address, setAddress] = useState({
    fullName: user?.name ?? '',
    phone: '',
    line1: '',
    city: '',
  });
  const [method, setMethod] = useState('cod');
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '' });
  const [bkashNumber, setBkashNumber] = useState('');
  const [qrPaidAmount, setQrPaidAmount] = useState('');
  const [qrRef, setQrRef] = useState('');
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);
  const [placed, setPlaced] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (user?.name) {
      setAddress((a) => (a.fullName ? a : { ...a, fullName: user.name }));
    }
  }, [user?.name]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-500">
        Loading checkout...
      </div>
    );
  }

  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (placed) return <OrderSuccess order={placed} onOrderUpdated={setPlaced} />;
  if (!items.length) return <Navigate to="/cart" replace />;

  const setA = (key) => (e) => setAddress((a) => ({ ...a, [key]: e.target.value }));

  const validate = () => {
    if (!address.fullName.trim()) return 'Enter your full name.';
    if (!/^\+?\d[\d\s-]{6,}$/.test(address.phone.trim())) {
      return 'Enter a valid phone number.';
    }
    if (!address.line1.trim()) return 'Enter your street address.';
    if (!address.city.trim()) return 'Enter your city.';
    if (method === 'card') {
      if (card.number.replace(/\s/g, '').length !== 16) {
        return 'Enter a 16-digit card number.';
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry.trim())) {
        return 'Enter the expiry date as MM/YY.';
      }
      if (!/^\d{3,4}$/.test(card.cvv.trim())) return 'Enter a valid CVV.';
    }
    if (method === 'bkash' && !/^01\d{9}$/.test(bkashNumber.trim())) {
      return 'Enter a valid bKash number (01XXXXXXXXX).';
    }
    if (method === 'qr') {
      const amount = Number(qrPaidAmount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return 'Enter the amount you paid after scanning the QR code.';
      }
    }
    return '';
  };

  const submit = (e) => {
    e.preventDefault();
    if (paying) return;

    const message = validate();
    if (message) return setError(message);

    setError('');
    setPaying(true);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      try {
        const order = await checkout({
          shippingAddress: {
            fullName: address.fullName.trim(),
            phone: address.phone.trim(),
            line1: address.line1.trim(),
            city: address.city.trim(),
          },
          paymentMethod: method,
          ...(method === 'qr' && {
            paidAmount: Number(qrPaidAmount),
            paymentRef: qrRef.trim(),
          }),
        });
        if (order) setPlaced(order);
      } catch (err) {
        setError(err?.message || 'Unable to place order. Please try again.');
      } finally {
        setPaying(false);
      }
    }, 1200);
  };

  return (
    <div className="pb-10">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-slate-500">
        <Link to="/cart" className="transition hover:text-blue-700">
          Cart
        </Link>
        <span>/</span>
        <span className="font-semibold text-slate-900">Checkout</span>
      </nav>

      <h1 className="mb-8 text-2xl font-bold text-slate-900 sm:text-3xl">Checkout</h1>

      <form id="checkout-form" onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Section title="Shipping address">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full name">
                <input
                  className={inputClass}
                  value={address.fullName}
                  onChange={setA('fullName')}
                  disabled={paying}
                />
              </Field>
              <Field label="Phone number">
                <input
                  type="tel"
                  autoComplete="tel"
                  className={inputClass}
                  placeholder="01XXXXXXXXX"
                  value={address.phone}
                  onChange={setA('phone')}
                  disabled={paying}
                />
              </Field>
              <Field label="Street address" className="sm:col-span-2">
                <input
                  className={inputClass}
                  placeholder="House, road, area"
                  value={address.line1}
                  onChange={setA('line1')}
                  disabled={paying}
                />
              </Field>
              <Field label="City">
                <input
                  className={inputClass}
                  value={address.city}
                  onChange={setA('city')}
                  disabled={paying}
                />
              </Field>
            </div>
          </Section>

          <Section title="Payment method">
            <div className="space-y-3">
              {PAYMENT_METHODS.map((m) => (
                <label
                  key={m.id}
                  className={`flex cursor-pointer items-start gap-4 rounded-xl border p-4 transition ${
                    method === m.id
                      ? 'border-blue-700 bg-blue-50/50 ring-2 ring-blue-700/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={m.id}
                    checked={method === m.id}
                    onChange={() => setMethod(m.id)}
                    disabled={paying}
                    className="mt-1 size-4 accent-blue-700"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-slate-900">{m.label}</span>
                    <span className="block text-xs text-slate-500">{m.desc}</span>
                  </span>
                </label>
              ))}
            </div>

            {method === 'card' && (
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <Field label="Card number" className="sm:col-span-2">
                  <input
                    inputMode="numeric"
                    autoComplete="cc-number"
                    placeholder="1234 5678 9012 3456"
                    className={inputClass}
                    value={card.number}
                    disabled={paying}
                    onChange={(e) =>
                      setCard((c) => ({
                        ...c,
                        number: e.target.value
                          .replace(/\D/g, '')
                          .slice(0, 16)
                          .replace(/(\d{4})(?=\d)/g, '$1 '),
                      }))
                    }
                  />
                </Field>
                <Field label="Expiry (MM/YY)">
                  <input
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="MM/YY"
                    className={inputClass}
                    value={card.expiry}
                    disabled={paying}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                      const formatted =
                        digits.length > 2
                          ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                          : digits;
                      setCard((c) => ({ ...c, expiry: formatted }));
                    }}
                  />
                </Field>
                <Field label="CVV">
                  <input
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="123"
                    className={inputClass}
                    value={card.cvv}
                    disabled={paying}
                    onChange={(e) =>
                      setCard((c) => ({
                        ...c,
                        cvv: e.target.value.replace(/\D/g, '').slice(0, 4),
                      }))
                    }
                  />
                </Field>
              </div>
            )}

            {method === 'bkash' && (
              <div className="mt-6">
                <Field label="bKash number">
                  <input
                    inputMode="numeric"
                    placeholder="01XXXXXXXXX"
                    className={inputClass}
                    value={bkashNumber}
                    disabled={paying}
                    onChange={(e) =>
                      setBkashNumber(e.target.value.replace(/\D/g, '').slice(0, 11))
                    }
                  />
                </Field>
              </div>
            )}

            {method === 'qr' && (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
                  <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                        `${window.location.origin}/qr-pay?amount=${total}&items=${items
                          .map((i) => `${i.product?.title} x${i.qty}`)
                          .join(', ')}`
                      )}`}
                      alt="Scan to pay with QR code"
                      className="size-44 object-contain"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-4">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Scan QR code to pay {money(total)}
                      </p>
                      <p className="mt-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">
                        Make sure to scan the QR code to confirm your payment.
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        After scanning and paying, enter the paid amount below. An email will be sent
                        to the store admin with your product details to verify and mark your order Paid.
                      </p>
                    </div>

                    <Field label="Paid amount (BDT)">
                      <input
                        type="number"
                        min="1"
                        placeholder={String(total)}
                        className={inputClass}
                        value={qrPaidAmount}
                        disabled={paying}
                        onChange={(e) => setQrPaidAmount(e.target.value)}
                      />
                    </Field>

                    <Field label="Transaction / Reference ID (optional)">
                      <input
                        type="text"
                        placeholder="e.g. TXN-98421"
                        className={inputClass}
                        value={qrRef}
                        disabled={paying}
                        onChange={(e) => setQrRef(e.target.value)}
                      />
                    </Field>
                  </div>
                </div>
              </div>
            )}
          </Section>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-44">
          <h2 className="text-lg font-bold text-slate-900">Your order</h2>

          <ul className="mt-5 max-h-60 space-y-3 overflow-y-auto pr-1 text-sm">
            {items.map((i, idx) => {
              const lineTotal = priceAfterDiscount(i.product) * (Number(i.qty) || 1);
              return (
                <li key={getId(i.product) ?? `order-item-${idx}`} className="flex justify-between gap-4">
                  <span className="min-w-0 text-slate-600">
                    <span className="line-clamp-1">{i.product?.title}</span>
                    <span className="text-slate-400"> × {i.qty}</span>
                  </span>
                  <span className="shrink-0 font-medium text-slate-900">
                    {money(lineTotal)}
                  </span>
                </li>
              );
            })}
          </ul>

          <dl className="mt-5 space-y-3 border-t border-slate-200 pt-5 text-sm">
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

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            form="checkout-form"
            disabled={paying}
            className="mt-6 w-full cursor-pointer rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {paying ? 'Processing payment...' : `Place order · ${money(total)}`}
          </button>

          <p className="mt-3 text-center text-xs text-slate-500">
            Demo mode: no real payment is taken. Free shipping on orders over {money(FREE_SHIPPING_OVER)}.
          </p>

          <Link
            to="/cart"
            className="mt-4 block text-center text-sm font-semibold text-blue-700 hover:underline"
          >
            Back to cart
          </Link>
        </aside>
      </form>
    </div>
  );
}