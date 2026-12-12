// src/pages/QrPayPage.jsx
import { Link, useSearchParams } from 'react-router-dom';
import { money } from '../utils/format';

export default function QrPayPage() {
  const [params] = useSearchParams();
  const amount = Number(params.get('amount')) || 0;
  const items = params.get('items') || '';

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-700">Wasir Tech QR Pay</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Payment Summary</h1>

        <div className="mt-5 rounded-2xl bg-slate-50 p-4">
          <p className="text-xs text-slate-500">Payable Amount</p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">{money(amount)}</p>
          {items && (
            <p className="mt-3 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-600">
              <strong className="text-slate-800">Items:</strong> {items}
            </p>
          )}
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-600">
          Complete your transfer of <strong>{money(amount)}</strong>, then return to the checkout
          screen, enter the paid amount, and submit your order so the store admin receives your
          payment confirmation email.
        </p>

        <Link
          to="/checkout"
          className="mt-6 block rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 py-3 text-center text-sm font-semibold text-white shadow-md shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800"
        >
          Return to checkout
        </Link>
      </div>
    </div>
  );
}
