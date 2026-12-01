import React, { useMemo, useState } from 'react';
import { PRODUCTS } from '../data/products';
import { VENDORS } from '../data/vendors';
import { ProductCard } from '../components/marketplace/ProductCard';
import { ProductFiltersPanel } from '../components/marketplace/ProductFiltersPanel';
import { EmptyState } from '../components/common/EmptyState';
import {
  filterAndSortProducts,
  ProductSortOption,
  StockFilterOption,
} from '../utils/productFiltering';

export const ProductsPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedVendor, setSelectedVendor] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [stockStatus, setStockStatus] = useState<StockFilterOption>('all');
  const [sortBy, setSortBy] = useState<ProductSortOption>('popularity');

  const filtered = useMemo(
    () =>
      filterAndSortProducts(PRODUCTS, VENDORS, {
        categorySlug: selectedCategory,
        vendorId: selectedVendor,
        minPrice: minPrice ? Number(minPrice) : null,
        maxPrice: maxPrice ? Number(maxPrice) : null,
        minRating,
        stockStatus,
        sortBy,
      }),
    [selectedCategory, selectedVendor, minPrice, maxPrice, minRating, stockStatus, sortBy]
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
            Browse {PRODUCTS.length} unique products across {VENDORS.length} verified local vendor
            storefronts.
          </p>
        </div>
      </div>

      <ProductFiltersPanel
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

      {filtered.length === 0 ? (
        <EmptyState
          title="No products match your active filters"
          description="Try widening your price range, lowering the minimum rating, or resetting filters."
          actionLabel="Browse All Shops"
          actionTo="/vendors"
        />
      ) : (
        <>
          <p style={{ fontSize: '0.88rem', color: 'var(--lm-slate-500)', marginBottom: '1rem' }}>
            Showing <strong>{filtered.length}</strong> of {PRODUCTS.length} products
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
