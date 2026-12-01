import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { PRODUCTS } from '../../data/products';
import { ProductCard } from '../../components/marketplace/ProductCard';
import { EmptyState } from '../../components/common/EmptyState';
import { AccountLayout } from './AccountLayout';

export const AccountWishlistPage: React.FC = () => {
  const { user } = useAuth();
  const { wishlistIds, wishlistSyncing, wishlistError } = useCart();

  const savedProducts = PRODUCTS.filter((p) => wishlistIds.includes(p.id));

  const content = (
    <div
      style={{
        backgroundColor: 'var(--lm-white)',
        border: '1px solid var(--lm-slate-200)',
        borderRadius: 'var(--radius-xl)',
        padding: '1.75rem',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h1 className="section-title" style={{ fontSize: '1.5rem' }}>My Wishlist</h1>
          <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
            {user
              ? 'Synced to your LOCAL MARKET account.'
              : 'Saved locally in your browser. Sign in to sync across devices.'}
          </p>
        </div>
        {!user && (
          <Link to="/login" className="btn btn-outline btn-sm">
            Sign In to Sync
          </Link>
        )}
      </div>

      {wishlistError && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--lm-red-50)',
            border: '1px solid #fecaca',
            color: 'var(--lm-red-600)',
            borderRadius: 'var(--radius-md)',
            padding: '0.75rem 0.9rem',
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '1rem',
          }}
        >
          <AlertCircle size={17} style={{ flexShrink: 0 }} />
          <span>{wishlistError}</span>
        </div>
      )}

      {wishlistSyncing ? (
        <p style={{ color: 'var(--lm-slate-500)', paddingBlock: '1.5rem' }}>
          Syncing your wishlist...
        </p>
      ) : savedProducts.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Tap the heart icon on any product to save it here for later."
          actionLabel="Explore Products"
          actionTo="/products"
        />
      ) : (
        <div className="grid-cards">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );

  if (user) {
    return <AccountLayout>{content}</AccountLayout>;
  }

  return <div className="container section">{content}</div>;
};
