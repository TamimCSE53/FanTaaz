// src/components/ProductsDropdown.jsx
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { getId } from '../utils/format';
import { ChevronDownIcon } from './Icons';

const isTouch = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches;

const chevron = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-4 shrink-0 text-slate-400 transition group-hover:text-blue-700"
    aria-hidden="true"
  >
    <path d="M9 18l6-6-6-6" />
  </svg>
);

const rowClass =
  'group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:bg-blue-50 focus-visible:text-blue-700 focus-visible:outline-none';

function MenuItem({ item, onNavigate }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const liRef = useRef(null);
  const closeTimerRef = useRef(null);

  const hasChildren = Array.isArray(item.children) && item.children.length > 0;
  const itemId = getId(item);
  const href = item.to ?? (itemId ? `/category/${itemId}` : null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openMenu = () => {
    clearCloseTimer();
    if (!hasChildren || !liRef.current) return;
    const rect = liRef.current.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - 264);
    setPos({ top: rect.top, left: Math.min(rect.right, maxLeft) });
    setOpen(true);
  };

  const scheduleClose = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => setOpen(false), 100);
  };

  useEffect(() => () => clearCloseTimer(), []);

  const content = (
    <>
      <span>{item.name}</span>
      {hasChildren && chevron}
    </>
  );

  return (
    <li
      ref={liRef}
      className="relative"
      onMouseEnter={() => !isTouch() && openMenu()}
      onMouseLeave={() => !isTouch() && scheduleClose()}
    >
      {href ? (
        <Link
          to={href}
          onClick={() => onNavigate?.()}
          onFocus={openMenu}
          onBlur={(e) => {
            if (!e.currentTarget.parentElement?.contains(e.relatedTarget)) {
              setOpen(false);
            }
          }}
          aria-haspopup={hasChildren || undefined}
          aria-expanded={hasChildren ? open : undefined}
          className={rowClass}
        >
          {content}
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => {
            if (hasChildren) setOpen((prev) => !prev);
          }}
          onFocus={openMenu}
          onBlur={(e) => {
            if (!e.currentTarget.parentElement?.contains(e.relatedTarget)) {
              setOpen(false);
            }
          }}
          aria-haspopup={hasChildren || undefined}
          aria-expanded={hasChildren ? open : undefined}
          className={rowClass}
        >
          {content}
        </button>
      )}

      {hasChildren &&
        open &&
        createPortal(
          <div
            data-products-dropdown-portal="true"
            className="fixed z-[60] w-64 pl-2"
            style={{ top: pos.top, left: pos.left }}
            onMouseEnter={() => !isTouch() && clearCloseTimer()}
            onMouseLeave={() => !isTouch() && scheduleClose()}
          >
            <ul className="max-h-[70vh] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/10">
              {item.children.map((child, idx) => (
                <MenuItem
                  key={getId(child) ?? `${child.name}-${idx}`}
                  item={child}
                  onNavigate={onNavigate}
                />
              ))}
            </ul>
          </div>,
          document.body
        )}
    </li>
  );
}

export default function ProductsDropdown({ categories = [], label = 'Our Products' }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const onPointerDown = (e) => {
      const target = e.target;
      const inPortal =
        target instanceof Element &&
        Boolean(target.closest('[data-products-dropdown-portal="true"]'));
      if (
        !inPortal &&
        wrapperRef.current &&
        !wrapperRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleNavigate = () => setOpen(false);
  const safeCategories = Array.isArray(categories) ? categories : [];

  return (
    <div
      ref={wrapperRef}
      className="relative inline-block"
      onMouseEnter={() => !isTouch() && setOpen(true)}
      onMouseLeave={() => !isTouch() && setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        className="flex h-11 cursor-pointer items-center gap-2.5 rounded-[10px] bg-gradient-to-r from-blue-700 to-indigo-700 px-5 text-sm font-semibold text-white shadow-md shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4" aria-hidden="true">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
        {label}
        <ChevronDownIcon
          className={`size-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <div
        className={`absolute left-0 top-full z-50 w-[min(18rem,calc(100vw-1.5rem))] origin-top-left pt-2 transition duration-200 ${
          open ? 'visible scale-100 opacity-100' : 'invisible scale-95 opacity-0'
        }`}
      >
        <ul className="max-h-[70vh] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/10">
          {safeCategories.map((item, idx) => (
            <MenuItem
              key={getId(item) ?? `${item.name}-${idx}`}
              item={item}
              onNavigate={handleNavigate}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}