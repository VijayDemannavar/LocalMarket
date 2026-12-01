import React from 'react';
import { Star } from 'lucide-react';

interface RatingStarsProps {
  rating: number;
  reviewCount?: number;
}

export const RatingStars: React.FC<RatingStarsProps> = ({ rating, reviewCount }) => {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.28rem',
        fontSize: '0.82rem',
        fontWeight: 600,
        color: 'var(--lm-slate-700)',
      }}
      aria-label={`Rated ${rating.toFixed(1)} out of 5`}
    >
      <Star size={14} fill="#f59e0b" color="#f59e0b" aria-hidden="true" />
      <span>{rating.toFixed(1)}</span>
      {typeof reviewCount === 'number' && (
        <span style={{ color: 'var(--lm-slate-400)', fontWeight: 500 }}>
          ({reviewCount})
        </span>
      )}
    </span>
  );
};
