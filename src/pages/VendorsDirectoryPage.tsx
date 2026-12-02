import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useCatalog } from '../hooks/useCatalog';
import { CATEGORIES } from '../data/categories';
import { VendorCard } from '../components/marketplace/VendorCard';
import { EmptyState } from '../components/common/EmptyState';

export const VendorsDirectoryPage: React.FC = () => {
  const { vendors } = useCatalog();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCity, setSelectedCity] = useState('all');
  const [sortBy, setSortBy] = useState<'rating' | 'name'>('rating');

  const cities = useMemo(
    () => Array.from(new Set(vendors.map((v) => v.city))).sort(),
    [vendors]
  );

  const filteredVendors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vendors.filter((v) => {
      const matchesQuery =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.location.toLowerCase().includes(q);
      const matchesCategory =
        selectedCategory === 'all' || v.categorySlug === selectedCategory;
      const matchesCity = selectedCity === 'all' || v.city === selectedCity;
      return matchesQuery && matchesCategory && matchesCity;
    }).sort((a, b) =>
      sortBy === 'rating' ? b.rating - a.rating : a.name.localeCompare(b.name)
    );
  }, [vendors, search, selectedCategory, selectedCity, sortBy]);

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 className="section-title">Local Vendor Directory</h1>
          <p className="section-subtitle">
            Browse all {vendors.length} verified neighborhood shops across India. Click any shop to
            view its dedicated storefront.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-lg)',
          padding: '1rem',
          marginBottom: '1.75rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '0.85rem',
          alignItems: 'center',
        }}
      >
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            color="var(--lm-slate-400)"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="search"
            placeholder="Filter shops by name or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Filter shops"
            style={{
              width: '100%',
              padding: '0.58rem 0.75rem 0.58rem 2.2rem',
              border: '1px solid var(--lm-slate-300)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.9rem',
            }}
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label="Filter by category"
          style={{
            padding: '0.58rem 0.75rem',
            border: '1px solid var(--lm-slate-300)',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.9rem',
            backgroundColor: 'var(--lm-white)',
          }}
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={selectedCity}
          onChange={(e) => setSelectedCity(e.target.value)}
          aria-label="Filter by city"
          style={{
            padding: '0.58rem 0.75rem',
            border: '1px solid var(--lm-slate-300)',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.9rem',
            backgroundColor: 'var(--lm-white)',
          }}
        >
          <option value="all">All Cities</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <SlidersHorizontal size={16} color="var(--lm-slate-500)" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'rating' | 'name')}
            aria-label="Sort shops"
            style={{
              flex: 1,
              padding: '0.58rem 0.75rem',
              border: '1px solid var(--lm-slate-300)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.9rem',
              backgroundColor: 'var(--lm-white)',
            }}
          >
            <option value="rating">Highest Rated</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {filteredVendors.length === 0 ? (
        <EmptyState
          title="No matching shops found"
          description="Try clearing your search or selecting a different category or city."
          actionLabel="Reset All Filters"
          actionTo="/vendors"
        />
      ) : (
        <>
          <p style={{ fontSize: '0.88rem', color: 'var(--lm-slate-500)', marginBottom: '1rem' }}>
            Showing <strong>{filteredVendors.length}</strong> local shops
          </p>
          <div className="grid-vendors">
            {filteredVendors.map((vendor) => (
              <VendorCard key={vendor.id} vendor={vendor} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
