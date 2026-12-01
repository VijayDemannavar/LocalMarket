import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, BadgeCheck, Truck, Calendar, ArrowLeft } from 'lucide-react';
import { VENDORS } from '../data/vendors';
import { PRODUCTS } from '../data/products';
import { ProductCard } from '../components/marketplace/ProductCard';
import { RatingStars } from '../components/common/RatingStars';
import { EmptyState } from '../components/common/EmptyState';

export const ShopStorefrontPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [inStockOnly, setInStockOnly] = useState(false);

  const vendor = VENDORS.find((v) => v.slug === slug);

  // Strictly isolated to this vendor's products only
  const vendorProducts = useMemo(() => {
    if (!vendor) return [];
    return PRODUCTS.filter(
      (p) => p.vendorId === vendor.id && (!inStockOnly || p.inStock)
    );
  }, [vendor, inStockOnly]);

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
              Showing {vendorProducts.length} unique item(s) exclusively from this storefront.
            </p>
          </div>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '0.9rem',
              fontWeight: 500,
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

        {vendorProducts.length === 0 ? (
          <EmptyState
            title="No products match your filter"
            description="Uncheck the in-stock filter to view all items from this shop."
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
      </div>
    </div>
  );
};
