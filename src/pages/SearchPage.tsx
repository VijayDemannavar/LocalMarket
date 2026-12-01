import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PRODUCTS } from '../data/products';
import { VENDORS } from '../data/vendors';
import { ProductCard } from '../components/marketplace/ProductCard';
import { VendorCard } from '../components/marketplace/VendorCard';
import { EmptyState } from '../components/common/EmptyState';

export const SearchPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') ?? '').trim();
  const qLower = query.toLowerCase();

  const matchingVendors = useMemo(() => {
    if (!qLower) return [];
    return VENDORS.filter(
      (v) =>
        v.name.toLowerCase().includes(qLower) ||
        v.description.toLowerCase().includes(qLower) ||
        v.city.toLowerCase().includes(qLower) ||
        v.categoryName.toLowerCase().includes(qLower)
    );
  }, [qLower]);

  const matchingProducts = useMemo(() => {
    if (!qLower) return PRODUCTS;
    return PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(qLower) ||
        p.description.toLowerCase().includes(qLower) ||
        p.categoryName.toLowerCase().includes(qLower)
    );
  }, [qLower]);

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 className="section-title">
            {query ? `Search results for "${query}"` : 'Search LOCAL MARKET'}
          </h1>
          <p className="section-subtitle">
            Found {matchingVendors.length} shop(s) and {matchingProducts.length} product(s).
          </p>
        </div>
      </div>

      {matchingVendors.length === 0 && matchingProducts.length === 0 ? (
        <EmptyState
          title={`No results for "${query}"`}
          description="Try searching for another keyword like organic, kurta, charger, bakery, Jaipur, or Bengaluru."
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

          {matchingProducts.length > 0 && (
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
          )}
        </>
      )}
    </div>
  );
};
