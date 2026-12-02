import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, BadgeCheck, Truck, Calendar, ArrowLeft, Search } from 'lucide-react';
import { useCatalog } from '../hooks/useCatalog';
import { getShopReviews } from '../data/reviews';
import { ProductCard } from '../components/marketplace/ProductCard';
import { ReviewsSection } from '../components/marketplace/ReviewsSection';
import { RatingStars } from '../components/common/RatingStars';
import { EmptyState } from '../components/common/EmptyState';

export const ShopStorefrontPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { vendors, products, loading } = useCatalog();
  const [inStockOnly, setInStockOnly] = useState(false);
  const [shopSearch, setShopSearch] = useState('');
  const [selectedShopCategory, setSelectedShopCategory] = useState('all');

  const vendor = vendors.find((v) => v.slug === slug);

  const allVendorProducts = useMemo(() => {
    if (!vendor) return [];
    return products.filter((p) => p.vendorId === vendor.id);
  }, [vendor, products]);

  const shopCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of allVendorProducts) {
      map.set(p.categorySlug, p.categoryName);
    }
    return Array.from(map.entries()).map(([catSlug, catName]) => ({ catSlug, catName }));
  }, [allVendorProducts]);

  // Strictly isolated to this vendor's products only
  const vendorProducts = useMemo(() => {
    const q = shopSearch.trim().toLowerCase();
    return allVendorProducts.filter((p) => {
      if (inStockOnly && !p.inStock) return false;
      if (selectedShopCategory !== 'all' && p.categorySlug !== selectedShopCategory) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allVendorProducts, inStockOnly, selectedShopCategory, shopSearch]);

  if (loading && !vendor) {
    return (
      <div className="container section" style={{ textAlign: 'center', paddingBlock: '4rem' }}>
        <p style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>Loading shop storefront...</p>
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="container section">
        <EmptyState
          title="Shop Not Found"
          description="The vendor storefront you requested does not exist or may have moved."
          actionLabel="Browse All Shops"
          actionTo="/vendors"
        />
      </div>
    );
  }

  const shopReviews = getShopReviews(vendor.id);

  return (
    <div>
      {/* Shop Banner */}
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          borderBottom: '1px solid var(--lm-slate-200)',
        }}
      >
        <div style={{ height: 200, overflow: 'hidden', position: 'relative' }}>
          <img
            src={vendor.bannerUrl}
            alt={`${vendor.name} banner`}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <Link
            to="/vendors"
            className="btn btn-sm"
            style={{
              position: 'absolute',
              top: '1rem',
              left: '1rem',
              backgroundColor: 'rgba(255,255,255,0.92)',
              color: 'var(--lm-slate-900)',
            }}
          >
            <ArrowLeft size={14} />
            <span>All Shops</span>
          </Link>
        </div>

        <div className="container" style={{ paddingBottom: '1.75rem' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '1.25rem',
              marginTop: '-42px',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '1.1rem' }}>
              <img
                src={vendor.logoUrl}
                alt={`${vendor.name} logo`}
                style={{
                  width: 92,
                  height: 92,
                  borderRadius: 'var(--radius-lg)',
                  border: '4px solid var(--lm-white)',
                  boxShadow: 'var(--shadow-md)',
                  backgroundColor: 'var(--lm-white)',
                }}
              />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <h1 style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.9rem)', fontWeight: 800 }}>
                    {vendor.name}
                  </h1>
                  <BadgeCheck size={20} color="var(--lm-blue-600)" />
                  <span className="badge badge-blue">{vendor.categoryName}</span>
                </div>
                <p style={{ color: 'var(--lm-slate-600)', marginTop: '0.35rem', maxWidth: '64ch' }}>
                  {vendor.description}
                </p>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '1rem',
                    marginTop: '0.6rem',
                    fontSize: '0.84rem',
                    color: 'var(--lm-slate-500)',
                  }}
                >
                  <RatingStars rating={vendor.rating} reviewCount={vendor.reviewCount} />
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <MapPin size={14} /> {vendor.location}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Truck size={14} /> {vendor.deliveryModes.join(' • ')}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Calendar size={14} /> Est. {vendor.establishedYear}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Isolated Vendor Catalog */}
      <div className="container section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Products from {vendor.name}</h2>
            <p className="section-subtitle">
              Showing {vendorProducts.length} of {allVendorProducts.length} unique item(s)
              exclusively from this storefront.
            </p>
          </div>
        </div>

        {/* Search & Category Filter within Shop */}
        <div
          style={{
            backgroundColor: 'var(--lm-white)',
            border: '1px solid var(--lm-slate-200)',
            borderRadius: 'var(--radius-lg)',
            padding: '0.9rem 1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
          }}
        >
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '380px' }}>
            <Search
              size={15}
              color="var(--lm-slate-400)"
              style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="search"
              placeholder={`Search inside ${vendor.name}...`}
              value={shopSearch}
              onChange={(e) => setShopSearch(e.target.value)}
              aria-label={`Search products in ${vendor.name}`}
              style={{
                width: '100%',
                padding: '0.52rem 0.75rem 0.52rem 2.1rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--lm-slate-300)',
                fontSize: '0.88rem',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn-sm ${selectedShopCategory === 'all' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setSelectedShopCategory('all')}
            >
              All ({allVendorProducts.length})
            </button>
            {shopCategories.map((c) => (
              <button
                key={c.catSlug}
                type="button"
                className={`btn btn-sm ${selectedShopCategory === c.catSlug ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setSelectedShopCategory(c.catSlug)}
              >
                {c.catName}
              </button>
            ))}

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.86rem',
                fontWeight: 500,
                marginLeft: '0.5rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
              />
              <span>In-stock only</span>
            </label>
          </div>
        </div>

        {vendorProducts.length === 0 ? (
          <EmptyState
            title="No products match your shop search"
            description="Clear the shop search box or uncheck the in-stock filter to view all items from this store."
            actionLabel="Browse All Shops"
            actionTo="/vendors"
          />
        ) : (
          <div className="grid-cards">
            {vendorProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Shop Rating & Sample Reviews */}
        <ReviewsSection
          title={`Customer Reviews for ${vendor.name}`}
          averageRating={vendor.rating}
          totalReviews={vendor.reviewCount}
          reviews={shopReviews}
        />
      </div>
    </div>
  );
};
