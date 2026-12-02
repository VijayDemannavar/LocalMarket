import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User, MapPin, Heart, Package, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { supabase } from '../../lib/supabase';
import { CustomerAddress } from '../../types/auth';
import { AccountLayout } from './AccountLayout';

export const AccountOverviewPage: React.FC = () => {
  const { profile, user } = useAuth();
  const { wishlistIds, totalItems } = useCart();
  const [defaultAddress, setDefaultAddress] = useState<CustomerAddress | null>(null);

  useEffect(() => {
    if (!supabase || !user?.id) return;
    supabase
      .from('addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setDefaultAddress(data as CustomerAddress);
      });
  }, [user?.id]);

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
        <span className="badge badge-blue">
          {profile?.role === 'admin' ? 'Admin Dashboard' : 'Customer Account'}
        </span>
        <h1 className="section-title" style={{ marginTop: '0.5rem' }}>
          Welcome back, {profile?.full_name ?? 'Shopper'}
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', marginTop: '0.3rem', fontSize: '0.94rem' }}>
          Manage your profile details, delivery addresses, saved wishlist, and upcoming orders.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1rem',
            marginTop: '1.5rem',
          }}
        >
          <div style={{ padding: '1.15rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--lm-slate-200)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
              <User size={18} color="var(--lm-blue-700)" />
              <span>Profile</span>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--lm-slate-600)', marginTop: '0.45rem' }}>
              {profile?.email ?? user?.email}
              <br />
              {profile?.phone ? `+91 ${profile.phone}` : 'No mobile added yet'}
            </p>
            <Link to="/account/profile" className="section-link" style={{ marginTop: '0.65rem', fontSize: '0.84rem' }}>
              Edit Profile <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ padding: '1.15rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--lm-slate-200)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
              <MapPin size={18} color="var(--lm-blue-700)" />
              <span>Default Address</span>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--lm-slate-600)', marginTop: '0.45rem' }}>
              {defaultAddress
                ? `${defaultAddress.house_building}, ${defaultAddress.city} — ${defaultAddress.pin_code}`
                : 'No delivery address saved yet.'}
            </p>
            <Link to="/account/addresses" className="section-link" style={{ marginTop: '0.65rem', fontSize: '0.84rem' }}>
              Manage Addresses <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ padding: '1.15rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--lm-slate-200)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
              <Heart size={18} color="var(--lm-blue-700)" />
              <span>Saved Wishlist</span>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--lm-slate-600)', marginTop: '0.45rem' }}>
              <strong>{wishlistIds.length}</strong> saved item(s) • <strong>{totalItems}</strong> in cart
            </p>
            <Link to="/account/wishlist" className="section-link" style={{ marginTop: '0.65rem', fontSize: '0.84rem' }}>
              View Wishlist <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ padding: '1.15rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--lm-slate-200)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
              <Package size={18} color="var(--lm-blue-700)" />
              <span>Orders</span>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--lm-slate-600)', marginTop: '0.45rem' }}>
              Order history &amp; Razorpay/COD checkout launch in Stage 5.
            </p>
            <Link to="/account/orders" className="section-link" style={{ marginTop: '0.65rem', fontSize: '0.84rem' }}>
              View Orders <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </AccountLayout>
  );
};
