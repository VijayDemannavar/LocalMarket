import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, BadgeCheck } from 'lucide-react';
import { VendorShop } from '../../types/marketplace';
import { RatingStars } from '../common/RatingStars';

export const VendorCard: React.FC<{ vendor: VendorShop }> = ({ vendor }) => {
  return (
    <article className="card" style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'relative', height: 108, overflow: 'hidden' }}>
        <img
          src={vendor.bannerUrl}
          alt={`${vendor.name} storefront banner`}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <span
          className="badge badge-blue"
          style={{
            position: 'absolute',
            top: '0.65rem',
            right: '0.65rem',
            backgroundColor: 'rgba(255,255,255,0.94)',
          }}
        >
          {vendor.categoryName}
        </span>
      </div>

      <div style={{ padding: '0 1.15rem 1.15rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            marginTop: '-28px',
            marginBottom: '0.75rem',
          }}
        >
          <img
            src={vendor.logoUrl}
            alt={`${vendor.name} logo`}
            style={{
              width: 58,
              height: 58,
              borderRadius: 'var(--radius-md)',
              border: '3px solid var(--lm-white)',
              boxShadow: 'var(--shadow-sm)',
              backgroundColor: 'var(--lm-white)',
            }}
          />
          <RatingStars rating={vendor.rating} reviewCount={vendor.reviewCount} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{vendor.name}</h3>
          <BadgeCheck size={16} color="var(--lm-blue-600)" aria-label="Verified Shop" />
        </div>

        <p
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            fontSize: '0.8rem',
            color: 'var(--lm-slate-500)',
            marginTop: '0.25rem',
          }}
        >
          <MapPin size={13} />
          <span>{vendor.location}</span>
        </p>

        <p
          style={{
            fontSize: '0.87rem',
            color: 'var(--lm-slate-600)',
            marginTop: '0.6rem',
            flex: 1,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {vendor.description}
        </p>

        <div style={{ marginTop: '1rem' }}>
          <Link
            to={`/shop/${vendor.slug}`}
            className="btn btn-outline btn-sm"
            style={{ width: '100%' }}
          >
            <span>Visit Shop</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
};
