import React from 'react';
import { Link } from 'react-router-dom';
import { Package, Info } from 'lucide-react';
import { AccountLayout } from './AccountLayout';

export const AccountOrdersPage: React.FC = () => {
  return (
    <AccountLayout>
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '1.75rem',
        }}
      >
        <h1 className="section-title" style={{ fontSize: '1.5rem' }}>
          My Orders
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.9rem', marginTop: '0.2rem', marginBottom: '1.5rem' }}>
          Track your multi-vendor orders, self-delivery updates, and partner shipments.
        </p>

        <div
          style={{
            backgroundColor: 'var(--lm-blue-50)',
            border: '1px solid #bfdbfe',
            borderRadius: 'var(--radius-lg)',
            padding: '1.25rem',
            display: 'flex',
            gap: '0.85rem',
            alignItems: 'flex-start',
            color: 'var(--lm-blue-900)',
          }}
        >
          <Info size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong style={{ display: 'block', marginBottom: '0.25rem' }}>
              Orders &amp; Checkout Launch in Stage 5
            </strong>
            <p style={{ fontSize: '0.9rem' }}>
              Order placement, Razorpay payment verification (UPI, Cards, Net Banking, Wallets), and
              Cash on Delivery fulfillment will be connected in the next stage.
            </p>
          </div>
        </div>

        <div style={{ textAlign: 'center', paddingBlock: '2.5rem' }}>
          <Package size={44} color="var(--lm-slate-300)" style={{ marginInline: 'auto' }} />
          <p style={{ fontWeight: 700, marginTop: '0.75rem' }}>No orders placed yet</p>
          <Link to="/products" className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }}>
            Continue Shopping
          </Link>
        </div>
      </div>
    </AccountLayout>
  );
};
