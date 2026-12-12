// src/context/StoreContext.jsx
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as catalogApi from '../api/catalog';
import { getId, getProductCategoryId } from '../utils/format';
import { useAuth } from './AuthContext';

const StoreContext = createContext(null);

const initialState = {
  categories: [],
  products: [],
  announcements: [],
  heroSlides: [],
  users: [],
};

export function StoreProvider({ children }) {
  const { isAdmin } = useAuth();
  const [data, setData] = useState(initialState);
  const [loading, setLoading] = useState(true);

  const refreshPublic = useCallback(async () => {
    setLoading(true);
    try {
      const [categories, products, heroSlides, announcements] = await Promise.all([
        catalogApi.getCategories(),
        catalogApi.getProducts({ limit: 100 }),
        catalogApi.getHeroSlides(),
        catalogApi.getAnnouncements(),
      ]);
      setData((prev) => ({
        ...prev,
        categories,
        products,
        heroSlides,
        announcements,
      }));
    } catch {
      // Keep existing state on transient network errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPublic();
  }, [refreshPublic]);

  useEffect(() => {
    if (!isAdmin) {
      setData((prev) => ({ ...prev, users: [] }));
      return undefined;
    }

    let active = true;
    const loadAdminData = async () => {
      try {
        const [categories, products, heroSlides, announcements, users] = await Promise.all([
          catalogApi.getAdminCategories(),
          catalogApi.getAdminProducts(),
          catalogApi.getAdminHeroSlides(),
          catalogApi.getAdminAnnouncements(),
          catalogApi.getAdminUsers(),
        ]);
        if (active) {
          setData((prev) => ({
            ...prev,
            categories,
            products,
            heroSlides,
            announcements,
            users,
          }));
        }
      } catch {
        // Ignore if session expired
      }
    };

    loadAdminData();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const actions = useMemo(
    () => ({
      addCategory: async (name) => {
        const category = await catalogApi.createCategory(name);
        setData((d) => ({ ...d, categories: [...d.categories, category] }));
        return category;
      },

      deleteCategory: async (id) => {
        await catalogApi.deleteCategory(id);
        const targetId = String(id);
        setData((d) => ({
          ...d,
          categories: d.categories.filter((c) => String(getId(c)) !== targetId),
          products: d.products.filter(
            (p) => String(getProductCategoryId(p) ?? '') !== targetId
          ),
          heroSlides: d.heroSlides.map((s) =>
            String(s.categoryId ?? '') === targetId ? { ...s, categoryId: '' } : s
          ),
        }));
      },

      saveProduct: async (product) => {
        const existingId = getId(product);
        const saved = existingId
          ? await catalogApi.updateProduct(existingId, product)
          : await catalogApi.createProduct(product);

        setData((d) => ({
          ...d,
          products: d.products.some((p) => String(getId(p)) === String(getId(saved)))
            ? d.products.map((p) =>
                String(getId(p)) === String(getId(saved)) ? saved : p
              )
            : [saved, ...d.products],
        }));
        return saved;
      },

      deleteProduct: async (id) => {
        await catalogApi.deleteProduct(id);
        const targetId = String(id);
        setData((d) => ({
          ...d,
          products: d.products.filter((p) => String(getId(p)) !== targetId),
        }));
      },

      addAnnouncement: async (text) => {
        const created = await catalogApi.createAnnouncement(text);
        setData((d) => ({ ...d, announcements: [...d.announcements, created] }));
        return created;
      },

      toggleAnnouncement: async (id) => {
        const updated = await catalogApi.toggleAnnouncement(id);
        setData((d) => ({
          ...d,
          announcements: d.announcements.map((a) =>
            String(getId(a)) === String(id) ? updated : a
          ),
        }));
        return updated;
      },

      deleteAnnouncement: async (id) => {
        await catalogApi.deleteAnnouncement(id);
        const targetId = String(id);
        setData((d) => ({
          ...d,
          announcements: d.announcements.filter((a) => String(getId(a)) !== targetId),
        }));
      },

      saveSlide: async (slide) => {
        const existingId = getId(slide);
        const saved = existingId
          ? await catalogApi.updateHeroSlide(existingId, slide)
          : await catalogApi.createHeroSlide(slide);

        setData((d) => ({
          ...d,
          heroSlides: d.heroSlides.some((s) => String(getId(s)) === String(getId(saved)))
            ? d.heroSlides.map((s) =>
                String(getId(s)) === String(getId(saved)) ? saved : s
              )
            : [...d.heroSlides, saved],
        }));
        return saved;
      },

      deleteSlide: async (id) => {
        await catalogApi.deleteHeroSlide(id);
        const targetId = String(id);
        setData((d) => ({
          ...d,
          heroSlides: d.heroSlides.filter((s) => String(getId(s)) !== targetId),
        }));
      },

      deleteUser: async (id) => {
        await catalogApi.deleteUser(id);
        const targetId = String(id);
        setData((d) => ({
          ...d,
          users: d.users.filter((u) => String(getId(u)) !== targetId),
        }));
      },

      refresh: refreshPublic,
    }),
    [refreshPublic]
  );

  const contextValue = useMemo(
    () => ({ ...data, loading, actions }),
    [data, loading, actions]
  );

  return <StoreContext.Provider value={contextValue}>{children}</StoreContext.Provider>;
}

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
};
