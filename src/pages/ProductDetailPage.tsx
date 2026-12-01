import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ShoppingCart,
  Heart,
  Store,
  Truck,
  ShieldCheck,
  MapPin,
  Plus,
  Minus,
} from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { VENDORS } from '../data/vendors';
import { useCart } from '../context/CartContext';
import { discountPercentage, formatInr } from '../utils/formatters';
import { RatingStars } from '../components/common/RatingStars';
import { ProductCard } from '../components/marketplace/ProductCard';
import { EmptyState } from '../components/common/EmptyState';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [quantity, setQuantity] = useState(1);
  const { addToCart, toggleWishlist, isWishlisted } = useCart();

  const product = PRODUCTS.find((p) => p.id === id);
  const vendor = product ? VENDORS.find((v) => v.id === product.vendorId) : undefined;

  if (!product) {
    return (
      <div className="container section">
        <EmptyState
          title="Product Not Found"
          description="This product may have been removed or the link is invalid."
          actionLabel="Browse Products"
          actionTo="/products"
        />
      </div>
    );
  }

  const discount = discountPercentage(product.priceInr, product.compareAtPriceInr);
  const wishlisted = isWishlisted(product.id);
  const sameVendorProducts = PRODUCTS.filter(
    (p) => p.vendorId === product.vendorId && p.id !== product.id
  );

  return (
    <div className="container section">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.45rem',
          fontSize: '0.85rem',
          color: 'var(--lm-slate-500)',
          marginBottom: '1.5rem',
        }}
      >
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to={`/category/${product.categorySlug}`}>{product.categoryName}</Link>
        {vendor && (
          <>
            <span>/</span>
            <Link to={`/shop/${vendor.slug}`}>{vendor.name}</Link>
          </>
        )}
        <span>/</span>
        <span style={{ color: 'var(--lm-slate-900)', fontWeight: 600 }}>{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '2.25rem',
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '1.75rem',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div>
          <img
            src={product.imageUrl}
            alt={product.name}
            style={{
              width: '100%',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--lm-slate-100)',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <Link to={`/category/${product.categorySlug}`} className="badge badge-blue">
              {product.categoryName}
            </Link>
            <h1 style={{ fontSize: 'clamp(1.5rem, 2.5vw, 2rem)', fontWeight: 800, marginTop: '0.6rem' }}>
              {product.name}
            </h1>
            <div style={{ marginTop: '0.5rem' }}>
              <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--lm-slate-900)' }}>
              {formatInr(product.priceInr)}
            </span>
            {product.compareAtPriceInr && (
              <span
                style={{
                  fontSize: '1.05rem',
                  color: 'var(--lm-slate-400)',
                  textDecoration: 'line-through',
                }}
              >
                {formatInr(product.compareAtPriceInr)}
              </span>
            )}
            {discount && <span className="badge badge-emerald">Save {discount}%</span>}
          </div>

          <p style={{ color: 'var(--lm-slate-600)', fontSize: '0.96rem', lineHeight: 1.65 }}>
            {product.description}
          </p>

          <div>
            {product.inStock ? (
              <span className="badge badge-emerald">
                In Stock ({product.stockCount} available)
              </span>
            ) : (
              <span className="badge badge-red">Currently Out of Stock</span>
            )}
          </div>

          {/* Quantity & Actions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center', marginTop: '0.4rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                border: '1px solid var(--lm-slate-300)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                <Minus size={15} />
              </button>
              <span style={{ paddingInline: '0.85rem', fontWeight: 700 }}>{quantity}</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setQuantity((q) => Math.min(product.stockCount || 1, q + 1))}
                aria-label="Increase quantity"
              >
                <Plus size={15} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={!product.inStock}
              onClick={() => addToCart(product, quantity)}
              style={{ flex: '1 1 180px' }}
            >
              <ShoppingCart size={18} />
              <span>{product.inStock ? 'Add to Cart' : 'Out of Stock'}</span>
            </button>

            <button
              type="button"
              className="btn btn-outline btn-lg"
              onClick={() => toggleWishlist(product.id, product.name)}
              aria-label="Toggle wishlist"
            >
              <Heart
                size={18}
                color={wishlisted ? '#dc2626' : 'var(--lm-blue-700)'}
                fill={wishlisted ? '#dc2626' : 'none'}
              />
            </button>
          </div>

          {/* Vendor Card */}
          {vendor && (
            <div
              style={{
                marginTop: '0.75rem',
                padding: '1rem',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--lm-blue-50)',
                border: '1px solid #bfdbfe',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <img
                  src={vendor.logoUrl}
                  alt={vendor.name}
                  style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)' }}
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{vendor.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--lm-slate-600)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <MapPin size={13} /> {vendor.location}
                  </div>
                </div>
              </div>
              <Link to={`/shop/${vendor.slug}`} className="btn btn-outline btn-sm">
                <Store size={14} />
                <span>Visit Shop</span>
              </Link>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1.25rem',
              fontSize: '0.84rem',
              color: 'var(--lm-slate-600)',
              paddingTop: '0.5rem',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Truck size={15} color="var(--lm-blue-700)" />
              {vendor ? vendor.deliveryModes.join(' / ') : 'Local Delivery'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <ShieldCheck size={15} color="var(--lm-emerald-600)" />
              Verified LOCAL MARKET Merchant
            </span>
          </div>
        </div>
      </div>

      {/* More from same vendor */}
      {sameVendorProducts.length > 0 && vendor && (
        <section style={{ marginTop: '3rem' }}>
          <div className="section-header">
            <div>
              <h2 className="section-title">More from {vendor.name}</h2>
              <p className="section-subtitle">Other unique items available in this vendor’s shop.</p>
            </div>
            <Link to={`/shop/${vendor.slug}`} className="section-link">
              View full shop
            </Link>
          </div>
          <div className="grid-cards">
            {sameVendorProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
