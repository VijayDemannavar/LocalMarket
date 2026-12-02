import React, { useEffect, useState } from 'react';
import { AdminDashboardLayout } from './AdminDashboardLayout';
import { supabase } from '../../lib/supabase';

interface CustomerRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

export const AdminCustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase
      .from('profiles')
      .select('id, full_name, email, phone, role, is_active, created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchError }) => {
        if (!active) return;
        if (fetchError) setError(fetchError.message);
        else setCustomers((data as CustomerRow[]) || []);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = customers.filter(
    (c) =>
      (c.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.phone || '').includes(search)
  );

  return (
    <AdminDashboardLayout>
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
        <div>
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.2rem', color: 'var(--lm-blue-900)' }}>
            Customer & User Directory
          </h2>
          <p style={{ margin: 0, color: 'var(--lm-slate-500)', fontSize: '0.9rem' }}>
            Read-only view of registered marketplace accounts.
          </p>
        </div>
        <input
          type="search"
          className="input"
          placeholder="Search name, email, or phone..."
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
          Loading users...
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--lm-slate-500)' }}>
          No users found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filtered.map((c) => (
            <div key={c.id} className="card" style={{ padding: '1rem 1.1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
              <div>
                <h3 style={{ margin: '0 0 0.2rem', fontSize: '1rem', color: 'var(--lm-blue-900)' }}>
                  {c.full_name || 'Unnamed User'}
                </h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--lm-slate-500)' }}>
                  {c.email} {c.phone ? `· ${c.phone}` : ''} · Joined {new Date(c.created_at).toLocaleDateString('en-IN')}
                </p>
              </div>
              <span
                style={{
                  padding: '0.22rem 0.6rem',
                  borderRadius: '999px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  background: c.role === 'admin' ? '#dbeafe' : c.role === 'vendor' ? '#dcfce7' : 'var(--lm-slate-100)',
                  color: c.role === 'admin' ? '#1e40af' : c.role === 'vendor' ? '#166534' : 'var(--lm-slate-700)',
                }}
              >
                {c.role}
              </span>
            </div>
          ))}
        </div>
      )}
    </AdminDashboardLayout>
  );
};
