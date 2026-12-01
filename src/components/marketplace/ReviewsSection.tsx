import React from 'react';
import { BadgeCheck, Star } from 'lucide-react';
import { SampleReview } from '../../types/marketplace';

interface ReviewsSectionProps {
  title: string;
  averageRating: number;
  totalReviews: number;
  reviews: SampleReview[];
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  title,
  averageRating,
  totalReviews,
  reviews,
}) => {
  return (
    <section style={{ marginTop: '3rem' }}>
      <div className="section-header">
        <div>
          <h2 className="section-title">{title}</h2>
          <p className="section-subtitle">
            Average rating <strong>{averageRating.toFixed(1)} / 5.0</strong> across {totalReviews}{' '}
            customer reviews (sample preview data).
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '1.15rem',
        }}
      >
        {reviews.map((rev) => (
          <article
            key={rev.id}
            style={{
              backgroundColor: 'var(--lm-white)',
              border: '1px solid var(--lm-slate-200)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    size={14}
                    fill={i < rev.rating ? '#f59e0b' : 'none'}
                    color={i < rev.rating ? '#f59e0b' : '#cbd5e1'}
                  />
                ))}
              </div>
              <span style={{ fontSize: '0.76rem', color: 'var(--lm-slate-400)' }}>{rev.date}</span>
            </div>

            <h3 style={{ fontSize: '0.96rem', fontWeight: 700 }}>{rev.title}</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--lm-slate-600)', flex: 1 }}>
              {rev.comment}
            </p>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: '0.5rem',
                borderTop: '1px solid var(--lm-slate-100)',
                fontSize: '0.8rem',
                color: 'var(--lm-slate-500)',
              }}
            >
              <span style={{ fontWeight: 600, color: 'var(--lm-slate-700)' }}>{rev.authorName}</span>
              {rev.verifiedPurchase && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    color: 'var(--lm-emerald-600)',
                    fontWeight: 600,
                  }}
                >
                  <BadgeCheck size={13} /> Verified
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
