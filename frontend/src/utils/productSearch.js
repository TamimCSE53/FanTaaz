// src/utils/productSearch.js
import { getId, getProductCategoryId } from './format';

// Lowercase, remove accents and punctuation, collapse spaces.
export const normalize = (text = '') =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Returns the best matching available products.
 * A product is available when its category exists and its stock is not 0.
 * Each word typed must appear in the title, category, or description.
 */
export function searchProducts(products, categories, query, limit = 6) {
  const q = normalize(query);
  if (!q) return [];

  const terms = q.split(' ');
  const names = new Map(categories.map((c) => [String(getId(c)), c.name]));
  const matches = [];

  for (const product of products) {
    const categoryName = names.get(String(getProductCategoryId(product) ?? ''));
    if (!categoryName) continue;
    if (product.stock !== undefined && product.stock <= 0) continue;

    const title = normalize(product.title);
    const category = normalize(categoryName);
    const description = normalize(product.description);
    const haystack = `${title} ${category} ${description}`;

    if (!terms.every((t) => haystack.includes(t))) continue;

    let score = 0;
    if (title.startsWith(q)) score += 100;
    if (title.includes(q)) score += 50;
    if (category.includes(q)) score += 20;
    score += terms.filter((t) => title.includes(t)).length * 10;

    matches.push({ product, category: categoryName, score });
  }

  return matches
    .sort((a, b) => b.score - a.score || a.product.title.localeCompare(b.product.title))
    .slice(0, limit);
}