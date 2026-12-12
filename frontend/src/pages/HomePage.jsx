// src/pages/HomePage.jsx
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import {
  getId,
  getProductCategoryId,
  priceAfterDiscount,
  toTimestamp,
} from '../utils/format';
import HeroCarousel from '../components/HeroCarousel';
import CategoryIcon from '../components/CategoryIcon';
import CategoryMarquee from '../components/CategoryMarquee';
import CategoryShowcase from '../components/CategoryShowcase';
import ProductCard from '../components/ProductCard';
import ProductDetailModal from '../components/ProductDetailModal';

const SERVICE_PILLARS = [
  {
    title: '100% Authentic',
    desc: 'Verified genuine gadgets & gear',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
      />
    ),
  },
  {
    title: 'Express Delivery',
    desc: 'Free shipping on orders over ৳5,000',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"
      />
    ),
  },
  {
    title: 'Flexible Payment',
    desc: 'COD, bKash, Card & QR Pay supported',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"
      />
    ),
  },
  {
    title: 'Live Order Tracking',
    desc: 'Instant status updates via email & web',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
      />
    ),
  },
];

const QUICK_TABS = [
  { id: 'all', label: 'All Products' },
  { id: 'sale', label: 'On Sale' },
  { id: 'budget', label: 'Under ৳5,000' },
  { id: 'instock', label: 'Ready to Ship' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { categories, products, heroSlides, loading } = useStore();
  const { addToCart } = useCart();
  const [selected, setSelected] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  const categoryMap = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => {
      const cid = String(getId(c) ?? '');
      if (cid) map.set(cid, c.name);
    });
    return map;
  }, [categories]);

  const countsByCategory = useMemo(() => {
    const counts = new Map();
    products.forEach((p) => {
      const cid = String(getProductCategoryId(p) ?? '');
      if (cid) counts.set(cid, (counts.get(cid) ?? 0) + 1);
    });
    return counts;
  }, [products]);

  const flashDeals = useMemo(
    () =>
      [...products]
        .filter((p) => (Number(p?.discount) || 0) > 0)
        .sort((a, b) => (Number(b?.discount) || 0) - (Number(a?.discount) || 0))
        .slice(0, 4),
    [products]
  );

  const maxDiscount = flashDeals.length ? Number(flashDeals[0]?.discount) || 0 : 0;

  const filteredProducts = useMemo(() => {
    const sorted = [...products].sort(
      (a, b) => toTimestamp(b?.createdAt) - toTimestamp(a?.createdAt)
    );
    const matches = sorted.filter((p) => {
      if (activeTab === 'sale') return (Number(p?.discount) || 0) > 0;
      if (activeTab === 'budget') return priceAfterDiscount(p) <= 5000;
      if (activeTab === 'instock') return typeof p?.stock !== 'number' || p.stock > 0;
      return true;
    });
    return matches.slice(0, 8);
  }, [products, activeTab]);

  const selectedCatId = String(getProductCategoryId(selected) ?? '');
  const selectedCategoryName = categoryMap.get(selectedCatId);
  const isEmpty =
    !loading && categories.length === 0 && products.length === 0 && heroSlides.length === 0;

  return (
    <>
      {/* Hero grid: desktop category sidebar + hero carousel */}
      {(categories.length > 0 || heroSlides.length > 0) && (
        <section
          className={
            categories.length > 0 && heroSlides.length > 0
              ? 'grid gap-5 lg:grid-cols-[248px_1fr]'
              : ''
          }
        >
          {categories.length > 0 && heroSlides.length > 0 && (
            <aside className="hidden overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs lg:flex lg:flex-col">
              <div className="flex items-center justify-between bg-slate-900 px-4 py-3.5 text-white">
                <span className="text-xs font-bold uppercase tracking-wider">Categories</span>
                <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold">
                  {categories.length}
                </span>
              </div>
              <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto p-2 max-h-[378px]">
                {categories.map((cat) => {
                  const cid = String(getId(cat) ?? '');
                  const count = countsByCategory.get(cid) ?? 0;
                  return (
                    <li key={cid}>
                      <Link
                        to={`/category/${cid}`}
                        className="group flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-orange-50 hover:text-orange-600"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition group-hover:bg-orange-500 group-hover:text-white">
                            <CategoryIcon name={cat.name} className="size-4" />
                          </span>
                          <span className="truncate">{cat.name}</span>
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-slate-400 group-hover:text-orange-600">
                          {count}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </aside>
          )}

          {heroSlides.length > 0 && (
            <div className="min-w-0">
              <HeroCarousel
                slides={heroSlides}
                onCtaClick={(slide) =>
                  slide.categoryId && navigate(`/category/${slide.categoryId}`)
                }
              />
            </div>
          )}
        </section>
      )}

      {/* Trust & service pillars */}
      <section
        aria-label="Store guarantees"
        className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-4"
      >
        {SERVICE_PILLARS.map((item) => (
          <div
            key={item.title}
            className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:p-4"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 sm:size-11">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                className="size-5 sm:size-6"
                aria-hidden="true"
              >
                {item.icon}
              </svg>
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">{item.title}</p>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500 sm:text-xs">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </section>

      {isEmpty ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
          <h2 className="text-2xl font-bold text-slate-900">Store catalog is empty</h2>
          <p className="mt-2 text-sm text-slate-500">
            Products and categories added from the admin panel will appear here automatically.
          </p>
        </div>
      ) : (
        <>
          {/* Flash Deals (discounted products) */}
          {flashDeals.length > 0 && (
            <section
              id="flash-deals"
              className="mt-10 rounded-3xl border border-orange-200/80 bg-gradient-to-br from-orange-50/80 via-white to-amber-50/50 p-4 shadow-xs sm:mt-12 sm:p-6"
            >
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-gradient-to-r from-rose-600 to-orange-500 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm">
                    Flash Deals
                  </span>
                  <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                    Hot Discounts
                  </h2>
                  {maxDiscount > 0 && (
                    <span className="hidden rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 sm:inline-block">
                      Up to {maxDiscount}% OFF
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('sale');
                    document.getElementById('trending-catalog')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="cursor-pointer rounded-full bg-white px-4 py-1.5 text-xs font-bold text-orange-600 shadow-xs ring-1 ring-orange-200 transition hover:bg-orange-50 sm:text-sm"
                >
                  See all deals →
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                {flashDeals.map((product) => (
                  <ProductCard
                    key={getId(product)}
                    product={product}
                    categoryName={categoryMap.get(String(getProductCategoryId(product) ?? ''))}
                    onView={setSelected}
                    onAddToCart={addToCart}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Shop by Category strip */}
          {categories.length > 0 && (
            <section className="mt-10 sm:mt-12">
              <div className="mb-4 flex items-center justify-between gap-4 sm:mb-5">
                <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                  Shop by Category
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  {categories.length} departments
                </span>
              </div>
              <CategoryMarquee categories={categories} />
            </section>
          )}

          {/* Trending & Interactive Quick-Filter Catalog */}
          {products.length > 0 && (
            <section id="trending-catalog" className="mt-10 sm:mt-14">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                    Trending Picks
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                    Browse top items or filter instantly
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {QUICK_TABS.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition sm:px-4 sm:text-sm ${
                          active
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'border border-slate-200 bg-white text-slate-600 hover:border-orange-300 hover:text-orange-600'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
                  No products match this filter right now.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={getId(product)}
                      product={product}
                      categoryName={categoryMap.get(String(getProductCategoryId(product) ?? ''))}
                      onView={setSelected}
                      onAddToCart={addToCart}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Category-by-Category Showcases */}
          {categories.map((category) => {
            const catId = getId(category);
            return (
              <CategoryShowcase
                key={catId}
                category={category}
                products={products.filter(
                  (p) => String(getProductCategoryId(p) ?? '') === String(catId)
                )}
                onView={setSelected}
                onAddToCart={addToCart}
              />
            );
          })}
        </>
      )}

      <ProductDetailModal
        product={selected}
        categoryName={selectedCategoryName}
        onClose={() => setSelected(null)}
        onAddToCart={addToCart}
      />
    </>
  );
}
