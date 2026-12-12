// src/components/Header.jsx
import { Link } from 'react-router-dom';
import logo from '../assets/logo.png';
import { CartIcon } from './Icons';
import ProductsDropdown from './ProductsDropdown';
import SearchBar from './Searchbar';

const iconButton =
  'relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-700 transition hover:bg-orange-50 hover:text-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 sm:size-10';

function TrackIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

export default function Header({
  isLoggedIn = false,
  user,
  cartCount = 0,
  categories = [],
  onSearch,
  onLogin,
  onSignup,
  onProfile,
  onCart,
  onTrack,
}) {
  const safeCartCount = Math.max(0, Number(cartCount) || 0);
  const avatar = user?.avatarUrl ?? user?.avatar;
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase();

  return (
    <header className="w-full border-b border-slate-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-2.5 gap-y-2.5 px-3 py-3 sm:gap-x-3 sm:px-6 md:h-20 md:flex-nowrap md:gap-4 md:py-0">
        {/* Logo (row 1 left on phones, left on desktop) */}
        <Link to="/" className="order-1 flex shrink-0 items-center" aria-label="FanTaaz home">
          <img src={logo} alt="FanTaaz" className="h-8 w-auto sm:h-9 md:h-10" />
        </Link>

        {/* Forces mobile/tablet row break so dropdown never jumps beside right-side actions */}
        <div className="order-2 basis-full md:hidden" aria-hidden="true" />

        {/* Dropdown (row 2 on phones/tablets, middle on desktop) */}
        <div className="order-3 shrink-0 md:order-2">
          <ProductsDropdown categories={categories} />
        </div>

        {/* Search (row 3 on small phones, shares row 2 on sm, flexible middle on desktop) */}
        <div className="order-4 min-w-0 basis-full sm:flex-1 sm:basis-0 md:order-3 md:max-w-xl">
          <SearchBar onSubmit={onSearch} />
        </div>

        {/* Right: cart, track, account (row 1 right on phones, right side on desktop) */}
        <div className="order-1 ml-auto flex shrink-0 items-center gap-1 sm:gap-2 md:order-4 md:gap-3">
          <button
            type="button"
            onClick={onCart}
            aria-label={safeCartCount > 0 ? `Cart (${safeCartCount} items)` : 'Cart'}
            className={iconButton}
          >
            <CartIcon />
            {safeCartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex min-w-[18px] items-center justify-center rounded-full bg-orange-500 px-1 text-[11px] font-bold leading-[18px] text-white shadow-sm">
                {safeCartCount > 99 ? '99+' : safeCartCount}
              </span>
            )}
          </button>

          {onTrack && (
            <button
              type="button"
              onClick={onTrack}
              aria-label="Track order"
              className="hidden cursor-pointer items-center gap-2 rounded-full px-2.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-orange-50 hover:text-orange-600 sm:flex lg:px-3"
            >
              <TrackIcon />
              <span className="hidden lg:inline">Track Order</span>
            </button>
          )}

          <div className="mx-0.5 hidden h-6 w-px bg-slate-200 md:block" aria-hidden="true" />

          {isLoggedIn ? (
            <button
              type="button"
              onClick={onProfile}
              aria-label="Open profile"
              className="flex size-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25 ring-2 ring-white transition hover:scale-105 sm:size-10"
            >
              {avatar ? (
                <img src={avatar} alt="" className="size-full object-cover" />
              ) : initial ? (
                <span className="text-sm font-semibold">{initial}</span>
              ) : (
                <UserIcon />
              )}
            </button>
          ) : (
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={onLogin}
                className="cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 sm:px-4 sm:py-2 sm:text-sm"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={onSignup}
                className="cursor-pointer whitespace-nowrap rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-md shadow-orange-500/25 transition hover:from-orange-600 hover:to-amber-600 sm:px-4 sm:py-2 sm:text-sm"
              >
                Sign up
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quick e-commerce category & service navigation strip */}
      <nav
        aria-label="Quick store navigation"
        className="border-t border-slate-100 bg-slate-50/85"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 overflow-x-auto px-3 py-2 text-xs font-semibold text-slate-600 sm:px-6">
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              to="/"
              className="whitespace-nowrap rounded-full px-3 py-1 text-slate-800 transition hover:bg-white hover:text-orange-600 hover:shadow-xs"
            >
              Home
            </Link>
            {categories.slice(0, 7).map((cat) => (
              <Link
                key={cat.to}
                to={cat.to}
                className="whitespace-nowrap rounded-full px-3 py-1 transition hover:bg-white hover:text-orange-600 hover:shadow-xs"
              >
                {cat.name}
              </Link>
            ))}
          </div>

          <div className="hidden shrink-0 items-center gap-4 text-slate-500 md:flex">
            <Link to="/track" className="whitespace-nowrap transition hover:text-orange-600">
              Track Order
            </Link>
            <Link to="/returns" className="whitespace-nowrap transition hover:text-orange-600">
              Returns
            </Link>
            <Link to="/faq" className="whitespace-nowrap transition hover:text-orange-600">
              Help &amp; FAQ
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}
