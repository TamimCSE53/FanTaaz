// src/admin/OrdersPage.jsx
import { useCallback, useEffect, useState } from 'react';
import * as ordersApi from '../api/orders';
import { getId, money } from '../utils/format';
import { PageHeader, btnDanger, btnGhost, btnPrimary, card } from './AdminUI';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'qr', label: 'QR Payments' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STATUS_BADGE = {
  processing: 'bg-amber-100 text-amber-800',
  shipped: 'bg-blue-100 text-blue-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-rose-100 text-rose-700',
};

const formatDate = (value) => {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await ordersApi.getAdminOrders();
      setOrders(list);
    } catch (err) {
      setError(err?.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (order, nextStatus) => {
    const id = getId(order);
    const label =
      nextStatus === 'shipped'
        ? 'mark as Shipped'
        : nextStatus === 'delivered'
          ? 'mark as Delivered'
          : 'Cancel';

    if (!window.confirm(`${label} order ${order.orderNumber}? An email will be sent to the customer.`)) {
      return;
    }

    setError('');
    setNotice('');
    setBusyId(id);
    try {
      const updated = await ordersApi.updateAdminOrderStatus(id, nextStatus);
      setOrders((prev) =>
        prev.map((o) =>
          getId(o) === id ? { ...updated, user: o.user } : o
        )
      );
      setNotice(`Order ${order.orderNumber} updated to "${nextStatus}" and customer notified by email.`);
    } catch (err) {
      setError(err?.message || 'Failed to update order status.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePaymentToggle = async (order, nextPaymentStatus) => {
    const id = getId(order);
    setError('');
    setNotice('');
    setBusyId(id);
    try {
      const updated = await ordersApi.updateAdminOrderPaymentStatus(id, nextPaymentStatus);
      setOrders((prev) =>
        prev.map((o) => (getId(o) === id ? { ...updated, user: o.user } : o))
      );
      setNotice(`Payment for order ${order.orderNumber} marked as "${nextPaymentStatus}".`);
    } catch (err) {
      setError(err?.message || 'Failed to update payment status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteOrder = async (order) => {
    if (!window.confirm(`Delete order ${order.orderNumber}? This cannot be undone.`)) {
      return;
    }
    const id = getId(order);
    setError('');
    setNotice('');
    setBusyId(id);
    try {
      await ordersApi.deleteAdminOrder(id);
      setOrders((prev) => prev.filter((o) => getId(o) !== id));
      setNotice(`Order ${order.orderNumber} deleted.`);
    } catch (err) {
      setError(err?.message || 'Failed to delete order.');
    } finally {
      setBusyId(null);
    }
  };

  const visible =
    filter === 'all'
      ? orders
      : filter === 'qr'
        ? orders.filter((o) => o.paymentMethod === 'qr')
        : orders.filter((o) => o.status === filter);

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle={`${orders.length} total orders`}
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const count =
            f.value === 'all'
              ? orders.length
              : f.value === 'qr'
                ? orders.filter((o) => o.paymentMethod === 'qr').length
                : orders.filter((o) => o.status === f.value).length;
          const active = filter === f.value;
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilter(f.value)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label} ({count})
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {notice}
        </p>
      )}

      <div className="space-y-4">
        {loading ? (
          <div className={`${card} p-10 text-center text-sm text-slate-500`}>Loading orders...</div>
        ) : visible.length === 0 ? (
          <div className={`${card} p-10 text-center text-sm text-slate-500`}>
            {orders.length ? `No ${filter} orders.` : 'No customer orders yet.'}
          </div>
        ) : (
          visible.map((order) => {
            const id = getId(order);
            const isBusy = busyId === id;

            return (
              <article key={id} className={`${card} p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-base font-bold text-slate-900">{order.orderNumber}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          STATUS_BADGE[order.status] ?? 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium uppercase text-slate-600">
                        {order.paymentMethod}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          order.paymentStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        Payment: {order.paymentStatus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Customer: <strong className="text-slate-700">{order.user?.name || order.shippingAddress?.fullName}</strong>{' '}
                      ({order.user?.email || '—'}) · Placed {formatDate(order.createdAt)}
                    </p>
                  </div>

                  <p className="text-xl font-extrabold text-slate-900">{money(order.total)}</p>
                </div>

                {order.paymentMethod === 'qr' && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-blue-700 px-2.5 py-0.5 font-semibold text-white">
                          QR Scanned
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-semibold ${
                            order.qrMailSent
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {order.qrMailSent
                            ? `Admin Mail Sent (${formatDate(order.qrMailSentAt)})`
                            : 'QR Submitted (Mail logged / not sent via SMTP)'}
                        </span>
                      </div>
                      <p className="text-slate-700">
                        Reported Paid: <strong>{money(order.paidAmount)}</strong> of{' '}
                        <strong>{money(order.total)}</strong>
                        {order.paymentRef ? ` · Ref: ${order.paymentRef}` : ''}
                      </p>
                    </div>
                    {order.paymentStatus !== 'paid' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePaymentToggle(order, 'paid')}
                        className={btnPrimary}
                      >
                        Confirm Paid
                      </button>
                    )}
                  </div>
                )}

                <ul className="mt-4 space-y-1.5 text-sm text-slate-700">
                  {(order.items ?? []).map((item, idx) => (
                    <li key={`${item.product}-${idx}`} className="flex justify-between gap-3">
                      <span className="truncate">
                        {item.title} <span className="text-slate-400">× {item.qty}</span>
                      </span>
                      <span className="shrink-0 font-medium text-slate-900">
                        {money(item.unitPrice * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                  <p className="text-xs text-slate-500">
                    Delivery: {order.shippingAddress?.fullName}, {order.shippingAddress?.line1},{' '}
                    {order.shippingAddress?.city} · {order.shippingAddress?.phone}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    {order.paymentStatus !== 'paid' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePaymentToggle(order, 'paid')}
                        className={btnGhost}
                      >
                        Mark Paid
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePaymentToggle(order, 'pending')}
                        className={btnGhost}
                      >
                        Mark Pending
                      </button>
                    )}

                    {order.status === 'processing' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(order, 'shipped')}
                          className={btnPrimary}
                        >
                          {isBusy ? 'Updating...' : 'Mark as Shipped'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(order, 'cancelled')}
                          className={btnDanger}
                        >
                          Cancel Order
                        </button>
                      </>
                    )}
                    {order.status === 'shipped' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(order, 'delivered')}
                        className={btnPrimary}
                      >
                        {isBusy ? 'Updating...' : 'Mark as Delivered'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteOrder(order)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-5 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isBusy ? 'Deleting...' : 'Delete Order'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </>
  );
}
