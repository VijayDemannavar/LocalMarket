import React from 'react';
import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel = 'Explore Marketplace',
  actionTo = '/',
}) => {
  return (
    <div
      style={{
        backgroundColor: 'var(--lm-white)',
        border: '1px solid var(--lm-slate-200)',
        borderRadius: 'var(--radius-lg)',
        padding: '3rem 1.5rem',
        textAlign: 'center',
        maxWidth: '520px',
        margin: '2rem auto',
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 'var(--radius-full)',
          backgroundColor: 'var(--lm-blue-50)',
          color: 'var(--lm-blue-700)',
          display: 'grid',
          placeItems: 'center',
          margin: '0 auto 1rem',
        }}
      >
        <SearchX size={26} />
      </div>
      <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{title}</h3>
      <p style={{ color: 'var(--lm-slate-500)', marginTop: '0.5rem', fontSize: '0.94rem' }}>
        {description}
      </p>
      <div style={{ marginTop: '1.25rem' }}>
        <Link to={actionTo} className="btn btn-primary">
          {actionLabel}
        </Link>
      </div>
    </div>
  );
};
