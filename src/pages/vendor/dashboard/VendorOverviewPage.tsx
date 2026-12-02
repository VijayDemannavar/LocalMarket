import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, ShoppingBag, Package, Star, ArrowRight } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';
import { OrderRecord } from '../../../types/orders';
import { formatInr } from '../../../utils/formatters';
import { VendorDashboardLayout } from './VendorDashboardLayout';

export const VendorOverviewPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [productCounts, setProductCounts] = useState({ total: 0, approved: 0, pending: 0 });
  const [avgRating, setAvgRating] = useState(0);

  useEffect(() => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }

    const load = async () => {
      const client = supabase;
      if (!client) return;

      const { data: shop } = await client
        .from('shops')
        .select('id, slug')
        .eq('vendor_id', user.id)
        .maybeSingle();

      const [prodRes, ordRes, revRes] = await Promise.all([
        client
          .from('catalog_products')
          .select('id, approval_status')
          .eq('owner_user_id', user.id),
        shop
          ? client
              .from('orders')
              .select('*')
              .or(`vendor_id.eq.${shop.id},vendor_id.eq.${shop.slug}`)
              .order('created_at', { ascending: false })
              .limit(10)
          : Promise.resolve({ data: [] }),
        shop
          ? client
              .from('product_reviews')
              .select('rating')
              .eq('shop_id', shop.id)
          : Promise.resolve({ data: [] }),
      ]);

      const prods = prodRes.data ?? [];
      setProductCounts({
        total: prods.length,
        approved: prods.filter((p) => p.approval_status === 'approved').length,
        pending: prods.filter((p) => p.approval_status === 'pending').length,
      });

      setOrders((ordRes.data ?? []) as OrderRecord[]);

      const ratings = (revRes.data ?? []) as { rating: number }[];
      if (ratings.length > 0) {
        setAvgRating(ratings.reduce((s, r) => s + r.rating, 0) / ratings.length);
      }

      setLoading(false);
    };

    void load();
  }, [user?.id]);

  const totalRevenue = orders
    .filter((o) => o.order_status !== 'cancelled')
    .reduce((s, o) => s + Number(o.total_inr), 0);

  return (
    <VendorDashboardLayout>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div
          style={{
            backgroundColor: 'var(--lm-white)',
            border: '1px solid var(--lm-slate-200)',
            borderRadius: 'var(--radius-xl)',
            padding: '1.5rem',
          }}
        >
          <h1 className="section-title" style={{ fontSize: '1.55rem' }}>
            Vendor Dashboard Overview
          </h1>
          <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Monitor your shop revenue, product approvals, and customer orders.
          </p>

          {loading ? (
            <p style={{ color: 'var(--lm-slate-500)', marginTop: '1.25rem' }}>Loading metrics...</p>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '1rem',
                marginTop: '1.25rem',
              }}
            >
              <div style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--lm-blue-50)', border: '1px solid #bfdbfe' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--lm-blue-800)', fontSize: '0.82rem', fontWeight: 700 }}>
                  <IndianRupee size={15} /> Total Revenue
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '0.35rem' }}>
                  {formatInr(totalRevenue)}
                </div>
              </div>

              <div style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--lm-slate-50)', border: '1px solid var(--lm-slate-200)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--lm-slate-600)', fontSize: '0.82rem', fontWeight: 700 }}>
                  <ShoppingBag size={15} /> Recent Orders
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '0.35rem' }}>
                  {orders.length}
                </div>
              </div>

              <div style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--lm-slate-50)', border: '1px solid var(--lm-slate-200)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--lm-slate-600)', fontSize: '0.82rem', fontWeight: 700 }}>
                  <Package size={15} /> Products
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '0.35rem' }}>
                  {productCounts.approved}{' '}
                  <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--lm-slate-500)' }}>
                    ({productCounts.pending} pending)
                  </span>
                </div>
              </div>

              <div style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--lm-slate-50)', border: '1px solid var(--lm-slate-200)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--lm-slate-600)', fontSize: '0.82rem', fontWeight: 700 }}>
                  <Star size={15} color="#f59e0b" /> Avg Rating
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '0.35rem' }}>
                  {avgRating > 0 ? avgRating.toFixed(1) : '—'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div
          style={{
            backgroundColor: 'var(--lm-white)',
            border: '1px solid var(--lm-slate-200)',
            borderRadius: 'var(--radius-xl)',
            padding: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Recent Shop Orders</h2>
            <Link to="/vendor/orders" className="section-link" style={{ fontSize: '0.85rem' }}>
              Manage All Orders <ArrowRight size={14} />
            </Link>
          </div>

          {orders.length === 0 ? (
            <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.9rem' }}>
              No orders received for your shop yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {orders.slice(0, 5).map((ord) => (
                <div
                  key={ord.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem 0.9rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--lm-slate-200)',
                    fontSize: '0.88rem',
                  }}
                >
                  <div>
                    <strong>{ord.order_number}</strong> • {ord.shipping_address.full_name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className="badge badge-blue">{ord.order_status}</span>
                    <strong>{formatInr(Number(ord.total_inr))}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </VendorDashboardLayout>
  );
};
