// src/components/OrderPaymentBox.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import * as ordersApi from '../api/orders';
import { useAuth } from '../context/AuthContext';
import { getId, money } from '../utils/format';

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 disabled:bg-slate-100';

const METHODS = [
  { id: 'qr', label: 'QR Code Pay' },
  { id: 'bkash', label: 'bKash' },
  { id: 'card', label: 'Card' },
];

export default function OrderPaymentBox({ order, onUpdated, defaultOpen = false }) {
  const { isLoggedIn, isAdmin } = useAuth();
  const [open, setOpen] = useState(defaultOpen);
  const [method, setMethod] = useState(order?.paymentMethod === 'bkash' ? 'bkash' : order?.paymentMethod === 'card' ? 'card' : 'qr');
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '' });
  const [bkashNumber, setBkashNumber] = useState('');
  const [qrPaidAmount, setQrPaidAmount] = useState(order?.paidAmount ? String(order.paidAmount) : '');
  const [qrRef, setQrRef] = useState(order?.paymentRef ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (!order || order.paymentStatus === 'paid' || order.status === 'cancelled') {
    return null;
  }

  const orderId = order.orderNumber ?? getId(order);
  const itemsSummary = (order.items ?? []).map((i) => `${i.title} x${i.qty}`).join(', ');

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setNotice('');

    let payload;
    if (method === 'card') {
      const digits = card.number.replace(/\s/g, '');
      if (digits.length !== 16) return setError('Enter a 16-digit card number.');
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry.trim())) {
        return setError('Enter expiry as MM/YY.');
      }
      if (!/^\d{3,4}$/.test(card.cvv.trim())) return setError('Enter a valid CVV.');
      payload = { paymentMethod: 'card', cardLast4: digits.slice(-4) };
    } else if (method === 'bkash') {
      if (!/^01\d{9}$/.test(bkashNumber.trim())) {
        return setError('Enter a valid bKash number (01XXXXXXXXX).');
      }
      payload = { paymentMethod: 'bkash', bkashNumber: bkashNumber.trim() };
    } else {
      const amt = Number(qrPaidAmount);
      if (!Number.isFinite(amt) || amt <= 0) {
        return setError('Enter the paid amount after scanning the QR code.');
      }
      payload = { paymentMethod: 'qr', paidAmount: amt, paymentRef: qrRef.trim() };
    }

    setSubmitting(true);
    try {
      const updated = await ordersApi.payOrder(orderId, payload);
      onUpdated?.(updated);
      setNotice(
        updated.paymentStatus === 'paid'
          ? 'Payment completed successfully.'
          : 'QR payment submitted! Store admin has been emailed to verify and mark Paid.'
      );
      setOpen(false);
    } catch (err) {
      setError(err?.message || 'Unable to submit payment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-700">
          <p className="font-bold text-amber-900">
            Payment Pending · Due: {money(order.total)}
          </p>
          {order.paymentMethod === 'qr' && Number(order.paidAmount) > 0 && (
            <p className="mt-0.5 text-blue-700">
              QR reported paid: {money(order.paidAmount)} (awaiting admin verification)
            </p>
          )}
        </div>

        {!isLoggedIn || isAdmin ? (
          <Link
            to="/login"
            className="rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-800"
          >
            Sign in to pay
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              setOpen((v) => !v);
              setError('');
            }}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-blue-800 hover:to-indigo-800"
          >
            {open ? 'Hide payment options' : 'Pay now'}
          </button>
        )}
      </div>

      {notice && (
        <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          {notice}
        </p>
      )}

      {open && isLoggedIn && !isAdmin && (
        <form onSubmit={submit} noValidate className="mt-4 space-y-4 border-t border-amber-200/80 pt-4">
          <div className="flex flex-wrap gap-2">
            {METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMethod(m.id);
                  setError('');
                }}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  method === m.id
                    ? 'bg-blue-700 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:border-blue-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {method === 'qr' && (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-start">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                  `${window.location.origin}/qr-pay?amount=${order.total}&items=${itemsSummary}`
                )}`}
                alt="QR Code for payment"
                className="size-36 shrink-0 rounded-lg border border-slate-200 object-contain p-1.5"
              />
              <div className="w-full space-y-3">
                <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">
                  Make sure to scan the QR code to confirm your payment.
                </p>
                <p className="text-xs text-slate-600">
                  Scan QR to pay <strong>{money(order.total)}</strong>, then enter the paid amount
                  to notify admin by email.
                </p>
                <input
                  type="number"
                  min="1"
                  placeholder={`Paid amount (e.g. ${order.total})`}
                  className={inputClass}
                  value={qrPaidAmount}
                  disabled={submitting}
                  onChange={(e) => setQrPaidAmount(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Transaction / Reference ID (optional)"
                  className={inputClass}
                  value={qrRef}
                  disabled={submitting}
                  onChange={(e) => setQrRef(e.target.value)}
                />
              </div>
            </div>
          )}

          {method === 'bkash' && (
            <input
              inputMode="numeric"
              placeholder="bKash number (01XXXXXXXXX)"
              className={inputClass}
              value={bkashNumber}
              disabled={submitting}
              onChange={(e) => setBkashNumber(e.target.value.replace(/\D/g, '').slice(0, 11))}
            />
          )}

          {method === 'card' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                inputMode="numeric"
                placeholder="Card number (16 digits)"
                className={`${inputClass} sm:col-span-2`}
                value={card.number}
                disabled={submitting}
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
              <input
                inputMode="numeric"
                placeholder="MM/YY"
                className={inputClass}
                value={card.expiry}
                disabled={submitting}
                onChange={(e) => {
                  const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setCard((c) => ({
                    ...c,
                    expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d,
                  }));
                }}
              />
              <input
                inputMode="numeric"
                placeholder="CVV"
                className={inputClass}
                value={card.cvv}
                disabled={submitting}
                onChange={(e) =>
                  setCard((c) => ({ ...c, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))
                }
              />
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="cursor-pointer rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50"
          >
            {submitting
              ? 'Submitting...'
              : method === 'qr'
                ? 'Submit QR payment'
                : `Pay ${money(order.total)}`}
          </button>
        </form>
      )}
    </div>
  );
}
