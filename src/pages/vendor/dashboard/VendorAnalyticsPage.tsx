import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';
import { OrderRecord } from '../../../types/orders';
import { formatInr } from '../../../utils/formatters';
import { VendorDashboardLayout } from './VendorDashboardLayout';

export const VendorAnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }

    supabase
      .from('shops')
      .select('id, slug')
      .eq('vendor_id', user.id)
      .maybeSingle()
      .then(async ({ data: shop }) => {
        if (!shop || !supabase) {
          setLoading(false);
          return;
        }
        const { data } = await supabase
          .from('orders')
          .select('*')
          .or(`vendor_id.eq.${shop.id},vendor_id.eq.${shop.slug}`)
          .order('created_at', { ascending: false });
        setOrders((data ?? []) as OrderRecord[]);
        setLoading(false);
      });
  }, [user?.id]);

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.order_status !== 'cancelled');
    const grossRevenue = activeOrders.reduce((s, o) => s + Number(o.total_inr), 0);
    const paidRevenue = activeOrders
      .filter((o) => o.payment_status === 'paid')
      .reduce((s, o) => s + Number(o.total_inr), 0);
    const codPending = activeOrders
      .filter((o) => o.payment_method === 'cod' && o.payment_status === 'pending')
      .reduce((s, o) => s + Number(o.total_inr), 0);

    const statusCounts = new Map<string, number>();
    for (const o of orders) {
      statusCounts.set(o.order_status, (statusCounts.get(o.order_status) ?? 0) + 1);
    }

    return { grossRevenue, paidRevenue, codPending, statusCounts };
  }, [orders]);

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
          Sales &amp; Earnings Analytics
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.88rem', marginTop: '0.2rem', marginBottom: '1.25rem' }}>
          Revenue summary and order status breakdown for your shop.
        </p>

        {loading ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>Loading analytics...</p>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--lm-blue-50)', border: '1px solid #bfdbfe' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--lm-blue-800)' }}>Gross Revenue</span>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: '0.3rem' }}>{formatInr(metrics.grossRevenue)}</div>
              </div>
              <div style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--lm-emerald-50)', border: '1px solid #a7f3d0' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--lm-emerald-600)' }}>Paid Online</span>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: '0.3rem' }}>{formatInr(metrics.paidRevenue)}</div>
              </div>
              <div style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--lm-slate-50)', border: '1px solid var(--lm-slate-200)' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--lm-slate-600)' }}>COD Pending</span>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: '0.3rem' }}>{formatInr(metrics.codPending)}</div>
              </div>
            </div>

            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '0.85rem' }}>
              Orders by Status
            </h2>
            {orders.length === 0 ? (
              <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.9rem' }}>No order data yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {Array.from(metrics.statusCounts.entries()).map(([status, count]) => {
                  const pct = Math.round((count / orders.length) * 100);
                  return (
                    <div key={status}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '0.2rem' }}>
                        <strong style={{ textTransform: 'capitalize' }}>{status.replace(/_/g, ' ')}</strong>
                        <span>{count} ({pct}%)</span>
                      </div>
                      <div style={{ height: 10, borderRadius: 'var(--radius-full)', backgroundColor: 'var(--lm-slate-100)', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', backgroundColor: 'var(--lm-blue-600)' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </VendorDashboardLayout>
  );
};
