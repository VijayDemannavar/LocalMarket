import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { Product } from '../../types/marketplace';
import { VENDORS } from '../../data/vendors';
import { useCart } from '../../context/CartContext';
import { discountPercentage, formatInr } from '../../utils/formatters';
import { RatingStars } from '../common/RatingStars';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { addToCart, toggleWishlist, isWishlisted } = useCart();
  const vendor = VENDORS.find((v) => v.id === product.vendorId);
  const discount = discountPercentage(product.priceInr, product.compareAtPriceInr);
  const wishlisted = isWishlisted(product.id);

  return (
    <article className="card" style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'relative' }}>
        <Link to={`/product/${product.id}`} style={{ display: 'block' }}>
          <img
            src={product.imageUrl}
            alt={product.name}
            style={{
              width: '100%',
              aspectRatio: '4 / 3',
              objectFit: 'cover',
            }}
          />
        </Link>

        {discount && (
          <span
            className="badge badge-emerald"
            style={{ position: 'absolute', top: '0.6rem', left: '0.6rem' }}
          >
            {discount}% OFF
          </span>
        )}

        {!product.inStock && (
          <span
            className="badge badge-red"
            style={{ position: 'absolute', top: '0.6rem', left: '0.6rem' }}
          >
            Out of Stock
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id, product.name)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          style={{
            position: 'absolute',
            top: '0.55rem',
            right: '0.55rem',
            width: 34,
            height: 34,
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--lm-slate-200)',
            backgroundColor: 'rgba(255,255,255,0.92)',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <Heart
            size={16}
            color={wishlisted ? '#dc2626' : '#475569'}
            fill={wishlisted ? '#dc2626' : 'none'}
          />
        </button>
      </div>

      <div style={{ padding: '0.95rem 1rem 1rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {vendor && (
          <Link
            to={`/shop/${vendor.slug}`}
            style={{
              fontSize: '0.76rem',
              fontWeight: 600,
              color: 'var(--lm-blue-700)',
              marginBottom: '0.25rem',
            }}
          >
            {vendor.name}
          </Link>
        )}

        <Link
          to={`/product/${product.id}`}
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: '0.97rem',
            color: 'var(--lm-slate-900)',
            lineHeight: 1.35,
          }}
        >
          {product.name}
        </Link>

        <div style={{ marginTop: '0.45rem' }}>
          <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '0.5rem',
            marginTop: '0.65rem',
          }}
        >
          <span style={{ fontSize: '1.12rem', fontWeight: 800, color: 'var(--lm-slate-900)' }}>
            {formatInr(product.priceInr)}
          </span>
          {product.compareAtPriceInr && (
            <span
              style={{
                fontSize: '0.82rem',
                color: 'var(--lm-slate-400)',
                textDecoration: 'line-through',
              }}
            >
              {formatInr(product.compareAtPriceInr)}
            </span>
          )}
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '0.85rem' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ width: '100%' }}
            disabled={!product.inStock}
            onClick={() => addToCart(product, 1)}
          >
            <ShoppingCart size={15} />
            <span>{product.inStock ? 'Add to Cart' : 'Unavailable'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
