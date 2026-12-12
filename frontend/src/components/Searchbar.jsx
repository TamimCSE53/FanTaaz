// src/components/Searchbar.jsx
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { getId, money, priceAfterDiscount } from '../utils/format';
import { searchProducts } from '../utils/productSearch';
import { CloseIcon } from './Icons';

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function Highlight({ text = '', terms = [] }) {
  if (typeof text !== 'string' || !text || !terms.length) return text;
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  return text.split(pattern).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="bg-transparent font-bold text-orange-600">
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute left-3.5 size-[18px] text-slate-400 transition-colors group-focus-within:text-orange-500" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export default function SearchBar({
  placeholder = 'Search phones, watches, headphones...',
  onSubmit,
  className = '',
}) {
  const navigate = useNavigate();
  const { products, categories } = useStore();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const inputId = useId();
  const listId = useId();

  const trimmed = query.trim();
  const terms = useMemo(() => trimmed.split(/\s+/).filter(Boolean), [trimmed]);
  const suggestions = useMemo(
    () => searchProducts(products, categories, trimmed),
    [products, categories, trimmed]
  );
  const showList = open && trimmed.length > 0;

  useEffect(() => {
    const onOutside = (e) => {
      if (!wrapRef.current?.contains(e.target)) {
        setOpen(false);
        setActive(-1);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
    };
  }, []);

  useEffect(() => {
    if (!showList || active < 0 || !listRef.current) return;
    const optionEl = listRef.current.children[active];
    optionEl?.scrollIntoView({ block: 'nearest' });
  }, [active, showList]);

  const search = (term, productId) => {
    if (!term) return;
    setOpen(false);
    setActive(-1);
    if (onSubmit) return onSubmit(term);

    const params = new URLSearchParams({ q: term });
    if (productId) params.set('open', String(productId));
    navigate(`/search?${params.toString()}`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const picked = showList && active >= 0 ? suggestions[active] : null;
    if (picked) {
      return search(picked.product.title, getId(picked.product));
    }
    search(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!suggestions.length) return;
      e.preventDefault();
      setOpen(true);
      const n = suggestions.length;
      setActive((a) => {
        if (a < 0) return e.key === 'ArrowDown' ? 0 : n - 1;
        return e.key === 'ArrowDown' ? (a + 1) % n : (a - 1 + n) % n;
      });
    } else if (e.key === 'Escape') {
      if (showList) {
        setOpen(false);
        setActive(-1);
      } else {
        setQuery('');
      }
    }
  };

  const clear = () => {
    setQuery('');
    setActive(-1);
    setOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div ref={wrapRef} className={`relative w-full max-w-[560px] ${className}`}>
      <form role="search" onSubmit={handleSubmit} className="group flex w-full items-center gap-2">
        <label htmlFor={inputId} className="sr-only">
          Search products
        </label>

        <div className="relative flex min-w-0 flex-1 items-center">
          <SearchIcon />

          <input
            ref={inputRef}
            id={inputId}
            type="search"
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActive(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="search"
            className="h-11 w-full min-w-0 appearance-none rounded-xl border border-slate-300 bg-slate-50/70 pl-10 pr-10 text-[15px] text-slate-900 outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-slate-400 hover:border-slate-400 focus:border-orange-500 focus:bg-white focus:ring-3 focus:ring-orange-500/20 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
          />

          {trimmed && (
            <button
              type="button"
              onClick={clear}
              aria-label="Clear search"
              className="absolute right-2.5 flex size-5 cursor-pointer items-center justify-center rounded-full bg-slate-200 text-slate-700 transition hover:bg-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:scale-90"
            >
              <CloseIcon className="size-3" />
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={!trimmed}
          className="h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 text-[15px] font-semibold text-white shadow-sm shadow-orange-500/25 transition hover:from-orange-600 hover:to-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 disabled:cursor-not-allowed disabled:opacity-50 max-sm:px-3.5"
        >
          Search
        </button>
      </form>

      {showList && (
        <div className="absolute left-0 right-0 top-full z-[70] mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15">
          {suggestions.length > 0 ? (
            <>
              <ul
                ref={listRef}
                id={listId}
                role="listbox"
                className="max-h-[60vh] overflow-y-auto p-2"
              >
                {suggestions.map(({ product, category }, i) => {
                  const productId = getId(product);
                  const title = product?.title ?? '';

                  return (
                    <li
                      key={productId ?? `${title}-${i}`}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={i === active}
                      onMouseEnter={() => setActive(i)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => search(title, productId)}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl p-2.5 transition ${
                        i === active ? 'bg-orange-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                        {product?.image ? (
                          <img
                            src={product.image}
                            alt=""
                            className="size-full object-contain p-1"
                          />
                        ) : (
                          <span className="text-sm font-bold text-slate-400">
                            {title.charAt(0).toUpperCase() || '?'}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          <Highlight text={title} terms={terms} />
                        </p>
                        <p className="truncate text-xs text-slate-500">{category}</p>
                      </div>

                      <p className="shrink-0 text-sm font-bold text-slate-900">
                        {money(priceAfterDiscount(product))}
                      </p>
                    </li>
                  );
                })}
              </ul>

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => search(trimmed)}
                className="block w-full cursor-pointer border-t border-slate-100 px-4 py-3 text-left text-sm font-semibold text-orange-600 transition hover:bg-slate-50"
              >
                See all results for “{trimmed}”
              </button>
            </>
          ) : (
            <p className="px-4 py-6 text-center text-sm text-slate-500">
              No available products match “{trimmed}”.
            </p>
          )}
        </div>
      )}
    </div>
  );
}