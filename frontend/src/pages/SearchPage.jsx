// src/pages/SearchPage.jsx
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { getId, getProductCategoryId } from '../utils/format';
import ProductCard from '../components/ProductCard';
import ProductDetailModal from '../components/ProductDetailModal';
import { searchProducts } from '../utils/productSearch';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const openId = params.get('open');
  const { products, categories } = useStore();
  const { addToCart } = useCart();
  const [selected, setSelected] = useState(null);

  const results = useMemo(
    () => searchProducts(products, categories, q, Infinity),
    [products, categories, q]
  );

  // Opens the product from a suggestion click.
  useEffect(() => {
    if (!openId) return;
    setSelected(products.find((p) => String(getId(p)) === String(openId)) ?? null);
  }, [openId, products]);

  const closeModal = () => {
    setSelected(null);
    if (openId) {
      const next = new URLSearchParams(params);
      next.delete('open');
      setParams(next, { replace: true });
    }
  };

  const categoryName = (id) =>
    categories.find((c) => String(getId(c)) === String(id))?.name;

  return (
    <div>
      <nav className="mb-6 flex items-center gap-2 text-sm text-slate-500">
        <Link to="/" className="transition hover:text-blue-700">
          Home
        </Link>
        <span>/</span>
        <span className="font-semibold text-slate-900">Search</span>
      </nav>

      <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
        {q ? <>Results for “{q}”</> : 'Search products'}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {q
          ? `${results.length} available product${results.length === 1 ? '' : 's'} found`
          : 'Type a product name in the search bar above.'}
      </p>

      {results.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {results.map(({ product }) => (
            <ProductCard
              key={getId(product)}
              product={product}
              onView={setSelected}
              onAddToCart={addToCart}
            />
          ))}
        </div>
      ) : (
        q && (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-semibold text-slate-900">No available products match “{q}”.</p>
            <p className="mt-1 text-sm text-slate-500">
              Try a shorter word, or browse our categories.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-700/25 transition hover:from-blue-800 hover:to-indigo-800"
            >
              Browse categories
            </Link>
          </div>
        )
      )}

      <ProductDetailModal
        product={selected}
        categoryName={selected ? categoryName(getProductCategoryId(selected)) : undefined}
        onClose={closeModal}
        onAddToCart={addToCart}
      />
    </div>
  );
}
