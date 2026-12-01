import React, { useMemo, useState } from 'react';
import { PRODUCTS } from '../data/products';
import { CATEGORIES } from '../data/categories';
import { ProductCard } from '../components/marketplace/ProductCard';
import { EmptyState } from '../components/common/EmptyState';

export const ProductsPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating'>(
    'featured'
  );

  const filtered = useMemo(() => {
    const list = PRODUCTS.filter((p) => {
      const catOk = selectedCategory === 'all' || p.categorySlug === selectedCategory;
      const stockOk = !inStockOnly || p.inStock;
      return catOk && stockOk;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.priceInr - b.priceInr);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.priceInr - a.priceInr);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [selectedCategory, inStockOnly, sortBy]);

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 className="section-title">All Marketplace Products</h1>
          <p className="section-subtitle">
            Browse {PRODUCTS.length} unique products across all local vendor storefronts.
          </p>
        </div>
      </div>

      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-lg)',
          padding: '1rem',
          marginBottom: '1.75rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
            style={{
              padding: '0.55rem 0.75rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--lm-slate-300)',
              backgroundColor: 'var(--lm-white)',
              fontSize: '0.9rem',
            }}
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem' }}>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
            />
            <span>In-stock only</span>
          </label>
        </div>

        <select
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc' | 'rating')
          }
          aria-label="Sort products"
          style={{
            padding: '0.55rem 0.75rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--lm-slate-300)',
            backgroundColor: 'var(--lm-white)',
            fontSize: '0.9rem',
          }}
        >
          <option value="featured">Sort: Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="rating">Customer Rating</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No products found"
          description="Try selecting a different category or disabling the stock filter."
          actionLabel="View All Products"
          actionTo="/products"
        />
      ) : (
        <div className="grid-cards">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
