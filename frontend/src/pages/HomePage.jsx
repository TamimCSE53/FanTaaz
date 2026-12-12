// src/pages/HomePage.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { getId, getProductCategoryId } from '../utils/format';
import HeroCarousel from '../components/HeroCarousel';
import CategoryMarquee from '../components/CategoryMarquee';
import CategoryShowcase from '../components/CategoryShowcase';
import ProductDetailModal from '../components/ProductDetailModal';

export default function HomePage() {
  const navigate = useNavigate();
  const { categories, products, heroSlides } = useStore();
  const { addToCart } = useCart();
  const [selected, setSelected] = useState(null);

  const selectedCatId = String(getProductCategoryId(selected) ?? '');
  const categoryName = categories.find(
    (c) => String(getId(c)) === selectedCatId
  )?.name;

  return (
    <>
      <HeroCarousel
        slides={heroSlides}
        onCtaClick={(slide) =>
          slide.categoryId && navigate(`/category/${slide.categoryId}`)
        }
      />

      <section className="mt-10 sm:mt-12">
        <h2 className="mb-5 text-xl font-bold text-slate-900 sm:mb-6 sm:text-3xl">
          Shop by category
        </h2>
        <CategoryMarquee categories={categories} />
      </section>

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

      <ProductDetailModal
        product={selected}
        categoryName={categoryName}
        onClose={() => setSelected(null)}
        onAddToCart={addToCart}
      />
    </>
  );
}
