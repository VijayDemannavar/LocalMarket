import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminDashboardLayout } from './AdminDashboardLayout';
import { supabase } from '../../lib/supabase';

interface ShopRow {
  id: string;
  vendor_id: string;
  name: string;
  slug: string;
  category_slug: string;
  address: string | null;
  city: string;
  pin_code: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  approval_status: string;
  onboarding_completed: boolean;
  is_active: boolean;
  created_at: string;
}

export const AdminVendorsPage: React.FC = () => {
  const [shops, setShops] = useState<ShopRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase
      .from('shops')
      .select(
        'id, vendor_id, name, slug, category_slug, address, city, pin_code, contact_phone, contact_email, approval_status, onboarding_completed, is_active, created_at'
      )
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchError }) => {
        if (!active) return;
        if (fetchError) setError(fetchError.message);
        else setShops((data as ShopRow[]) || []);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = shops.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.city.toLowerCase().includes(search.toLowerCase()) ||
      s.category_slug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminDashboardLayout>
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
        <div>
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.2rem', color: 'var(--lm-blue-900)' }}>
            Vendors & Shops
          </h2>
          <p style={{ margin: 0, color: 'var(--lm-slate-500)', fontSize: '0.9rem' }}>
            View all registered marketplace shops and their approval status.
          </p>
        </div>
        <input
          type="search"
          className="input"
          placeholder="Search shop, city, or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '240px', maxWidth: '100%' }}
        />
      </div>

      {error && (
        <div className="card" style={{ padding: '1rem', marginBottom: '1rem', background: '#fef2f2', color: '#991b1b' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--lm-slate-500)' }}>
          Loading shops...
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--lm-slate-500)' }}>
          No shops found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filtered.map((shop) => (
            <div key={shop.id} className="card" style={{ padding: '1rem 1.1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
              <div>
                <h3 style={{ margin: '0 0 0.2rem', fontSize: '1rem', color: 'var(--lm-blue-900)' }}>
                  {shop.name}
                </h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--lm-slate-600)' }}>
                  Category: {shop.category_slug} · Vendor: {shop.vendor_id.slice(0, 8)}… · Slug: <code>{shop.slug}</code>
                </p>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.83rem', color: 'var(--lm-slate-500)' }}>
                  {shop.address ? `${shop.address}, ` : ''}{shop.city}{shop.pin_code ? ` - ${shop.pin_code}` : ''}
                  {shop.contact_phone ? ` · ${shop.contact_phone}` : ''}
                  {shop.contact_email ? ` · ${shop.contact_email}` : ''}
                </p>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: 'var(--lm-slate-400)' }}>
                  Onboarding: {shop.onboarding_completed ? 'Completed' : 'Pending'} · Active: {shop.is_active ? 'Yes' : 'No'} · Created {new Date(shop.created_at).toLocaleDateString('en-IN')}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span
                  style={{
                    padding: '0.22rem 0.6rem',
                    borderRadius: '999px',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    background: shop.approval_status === 'approved' ? '#dcfce7' : '#fef3c7',
                    color: shop.approval_status === 'approved' ? '#166534' : '#92400e',
                  }}
                >
                  {shop.approval_status}
                </span>
                {shop.approval_status === 'approved' && (
                  <Link to={`/shop/${shop.slug}`} className="btn btn-outline btn-sm">
                    View Storefront
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminDashboardLayout>
  );
};
