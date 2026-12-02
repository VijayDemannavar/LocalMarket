import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { AdminDashboardLayout } from './AdminDashboardLayout';
import { supabase } from '../../lib/supabase';
import { formatInr } from '../../utils/formatters';

interface CatalogProductRow {
  id: string;
  name: string;
  vendor_name: string;
  category_slug: string;
  price_inr: number;
  stock: number;
  approval_status: string;
  is_active: boolean;
  created_at: string;
}

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<CatalogProductRow[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadProducts = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    let query = supabase
      .from('catalog_products')
      .select('id, name, vendor_name, category_slug, price_inr, stock, approval_status, is_active, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (filter !== 'all') {
      query = query.eq('approval_status', filter);
    }

    const { data, error } = await query;
    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setProducts((data as CatalogProductRow[]) || []);
    }
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleReview = async (productId: string, decision: 'approved' | 'rejected') => {
    if (!supabase) return;
    setActionId(productId);
    setMessage(null);

    const { error } = await supabase.rpc('review_vendor_product', {
      p_product_id: productId,
      p_decision: decision,
      p_notes: decision === 'approved' ? 'Approved by admin' : 'Rejected by admin',
    });

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({ type: 'success', text: `Product ${decision} successfully.` });
      await loadProducts();
    }
    setActionId(null);
  };

  return (
    <AdminDashboardLayout>
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
        <div>
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.2rem', color: 'var(--lm-blue-900)' }}>
            Product Management &amp; Approval
          </h2>
          <p style={{ margin: 0, color: 'var(--lm-slate-500)', fontSize: '0.9rem' }}>
            Review vendor product listings and approve or reject them.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className={`btn btn-sm ${filter === tab ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setFilter(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div
          className="card"
          style={{
            padding: '0.9rem 1rem',
            marginBottom: '1rem',
            background: message.type === 'error' ? '#fef2f2' : '#f0fdf4',
            borderColor: message.type === 'error' ? '#fecaca' : '#bbf7d0',
            color: message.type === 'error' ? '#991b1b' : '#166534',
          }}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--lm-slate-500)' }}>
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--lm-slate-500)' }}>
          No {filter === 'all' ? '' : filter} products found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {products.map((product) => (
            <div key={product.id} className="card" style={{ padding: '1rem 1.1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
              <div>
                <h3 style={{ margin: '0 0 0.2rem', fontSize: '1rem', color: 'var(--lm-blue-900)' }}>
                  {product.name}
                </h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--lm-slate-500)' }}>
                  {product.vendor_name} · {product.category_slug} · {formatInr(product.price_inr)} · Stock: {product.stock}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    padding: '0.22rem 0.6rem',
                    borderRadius: '999px',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    background:
                      product.approval_status === 'approved'
                        ? '#dcfce7'
                        : product.approval_status === 'rejected'
                          ? '#fee2e2'
                          : '#fef3c7',
                    color:
                      product.approval_status === 'approved'
                        ? '#166534'
                        : product.approval_status === 'rejected'
                          ? '#991b1b'
                          : '#92400e',
                  }}
                >
                  {product.approval_status}
                </span>
                {product.approval_status === 'pending' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={actionId === product.id}
                      onClick={() => handleReview(product.id, 'approved')}
                    >
                      <CheckCircle2 size={15} />
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={actionId === product.id}
                      onClick={() => handleReview(product.id, 'rejected')}
                    >
                      <XCircle size={15} />
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminDashboardLayout>
  );
};
