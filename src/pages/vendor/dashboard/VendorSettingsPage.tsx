import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { VendorDashboardLayout } from './VendorDashboardLayout';
import { ThemeSettingsCard } from '../../../components/common/ThemeSettingsCard';

export const VendorSettingsPage: React.FC = () => {
  const { profile, user } = useAuth();

  return (
    <VendorDashboardLayout>
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '1.5rem',
        }}
      >
        <h1 className="section-title" style={{ fontSize: '1.5rem' }}>
          Vendor Account Settings
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.88rem', marginTop: '0.2rem', marginBottom: '1.25rem' }}>
          Manage your merchant profile, shop branding, and optional subscription.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.92rem' }}>
          <div><strong>Owner Name:</strong> {profile?.full_name ?? '—'}</div>
          <div><strong>Email:</strong> {profile?.email ?? user?.email ?? '—'}</div>
          <div><strong>Role:</strong> <span className="badge badge-emerald">{profile?.role ?? 'vendor'}</span></div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.5rem' }}>
          <Link to="/vendor/onboarding" className="btn btn-primary btn-sm">
            Edit Shop Profile &amp; Branding
          </Link>
          <Link to="/account/profile" className="btn btn-outline btn-sm">
            Edit Personal Profile
          </Link>
          <Link to="/vendor/subscription" className="btn btn-outline btn-sm">
            Manage Optional Subscription
          </Link>
        </div>
      </div>
      <ThemeSettingsCard />
    </VendorDashboardLayout>
  );
};
