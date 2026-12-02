import React, { useMemo, useState } from 'react';
import { useCatalog } from '../hooks/useCatalog';
import { ProductCard } from '../components/marketplace/ProductCard';
import { ProductFiltersPanel } from '../components/marketplace/ProductFiltersPanel';
import { EmptyState } from '../components/common/EmptyState';
import {
  filterAndSortProducts,
  ProductSortOption,
  StockFilterOption,
} from '../utils/productFiltering';

export const ProductsPage: React.FC = () => {
  const { products, vendors, loading, error } = useCatalog();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedVendor, setSelectedVendor] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [stockStatus, setStockStatus] = useState<StockFilterOption>('all');
  const [sortBy, setSortBy] = useState<ProductSortOption>('popularity');

  const filtered = useMemo(
    () =>
      filterAndSortProducts(products, vendors, {
        categorySlug: selectedCategory,
        vendorId: selectedVendor,
        minPrice: minPrice ? Number(minPrice) : null,
        maxPrice: maxPrice ? Number(maxPrice) : null,
        minRating,
        stockStatus,
        sortBy,
      }),
    [products, vendors, selectedCategory, selectedVendor, minPrice, maxPrice, minRating, stockStatus, sortBy]
  );

  const handleReset = () => {
    setSelectedCategory('all');
    setSelectedVendor('all');
    setMinPrice('');
    setMaxPrice('');
    setMinRating(0);
    setStockStatus('all');
    setSortBy('popularity');
  };

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 className="section-title">All Marketplace Products</h1>
          <p className="section-subtitle">
            Browse {products.length} unique products across {vendors.length} verified local vendor
            storefronts.
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" style={{ color: 'var(--lm-red-600)', fontSize: '0.88rem', marginBottom: '1rem' }}>
          Live catalog sync warning: {error} (showing cached sample catalog).
        </p>
      )}

      <ProductFiltersPanel
        vendors={vendors}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        selectedVendor={selectedVendor}
        onVendorChange={setSelectedVendor}
        minPrice={minPrice}
        onMinPriceChange={setMinPrice}
        maxPrice={maxPrice}
        onMaxPriceChange={setMaxPrice}
        minRating={minRating}
        onMinRatingChange={setMinRating}
        stockStatus={stockStatus}
        onStockStatusChange={setStockStatus}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        onReset={handleReset}
      />

      {loading ? (
        <p style={{ color: 'var(--lm-slate-500)', paddingBlock: '2rem' }}>Loading approved catalog...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No products match your active filters"
          description="Try widening your price range, lowering the minimum rating, or resetting filters."
          actionLabel="Browse All Shops"
          actionTo="/vendors"
        />
      ) : (
        <>
          <p style={{ fontSize: '0.88rem', color: 'var(--lm-slate-500)', marginBottom: '1rem' }}>
            Showing <strong>{filtered.length}</strong> of {products.length} products
          </p>
          <div className="grid-cards">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
