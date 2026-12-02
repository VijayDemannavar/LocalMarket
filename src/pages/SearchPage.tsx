import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useCatalog } from '../hooks/useCatalog';
import { ProductCard } from '../components/marketplace/ProductCard';
import { VendorCard } from '../components/marketplace/VendorCard';
import { ProductFiltersPanel } from '../components/marketplace/ProductFiltersPanel';
import { EmptyState } from '../components/common/EmptyState';
import {
  filterAndSortProducts,
  ProductSortOption,
  StockFilterOption,
} from '../utils/productFiltering';

export const SearchPage: React.FC = () => {
  const { products, vendors, loading } = useCatalog();
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') ?? '').trim();
  const qLower = query.toLowerCase();

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedVendor, setSelectedVendor] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [stockStatus, setStockStatus] = useState<StockFilterOption>('all');
  const [sortBy, setSortBy] = useState<ProductSortOption>('popularity');

  const matchingVendors = useMemo(() => {
    if (!qLower) return [];
    return vendors.filter(
      (v) =>
        v.name.toLowerCase().includes(qLower) ||
        v.description.toLowerCase().includes(qLower) ||
        v.city.toLowerCase().includes(qLower) ||
        v.categoryName.toLowerCase().includes(qLower)
    );
  }, [vendors, qLower]);

  const matchingProducts = useMemo(
    () =>
      filterAndSortProducts(products, vendors, {
        query,
        categorySlug: selectedCategory,
        vendorId: selectedVendor,
        minPrice: minPrice ? Number(minPrice) : null,
        maxPrice: maxPrice ? Number(maxPrice) : null,
        minRating,
        stockStatus,
        sortBy,
      }),
    [products, vendors, query, selectedCategory, selectedVendor, minPrice, maxPrice, minRating, stockStatus, sortBy]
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
          <h1 className="section-title">
            {query ? `Search results for "${query}"` : 'Search LOCAL MARKET'}
          </h1>
          <p className="section-subtitle">
            Searches across product names, brands, categories, and vendor shop names. Found{' '}
            {matchingVendors.length} shop(s) and {matchingProducts.length} product(s).
          </p>
        </div>
      </div>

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
        <p style={{ color: 'var(--lm-slate-500)', paddingBlock: '2rem' }}>Searching live catalog...</p>
      ) : matchingVendors.length === 0 && matchingProducts.length === 0 ? (
        <EmptyState
          title={`No results for "${query || 'your filters'}"`}
          description="Try another keyword such as TechCore, Jaipur, sourdough, kurta, or reset your filters."
          actionLabel="Browse All Products"
          actionTo="/products"
        />
      ) : (
        <>
          {matchingVendors.length > 0 && (
            <section style={{ marginBottom: '2.75rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>
                Matching Local Shops ({matchingVendors.length})
              </h2>
              <div className="grid-vendors">
                {matchingVendors.map((v) => (
                  <VendorCard key={v.id} vendor={v} />
                ))}
              </div>
            </section>
          )}

          {matchingProducts.length > 0 ? (
            <section>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>
                Matching Products ({matchingProducts.length})
              </h2>
              <div className="grid-cards">
                {matchingProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          ) : (
            <EmptyState
              title="No matching products"
              description="Matching shops were found above, or try adjusting your product filters."
              actionLabel="Browse All Products"
              actionTo="/products"
            />
          )}
        </>
      )}
    </div>
  );
};
