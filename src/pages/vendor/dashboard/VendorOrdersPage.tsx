import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';
import { OrderRecord } from '../../../types/orders';
import { formatInr } from '../../../utils/formatters';
import { VendorDashboardLayout } from './VendorDashboardLayout';

const NEXT_STATUS_OPTIONS = [
  'confirmed',
  'processing',
  'packed',
  'ready_for_dispatch',
  'shipped',
  'out_for_delivery',
  'delivered',
  'delivery_failed',
  'returned',
];

export const VendorOrdersPage: React.FC = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: shop } = await supabase
      .from('shops')
      .select('id, slug')
      .eq('vendor_id', user.id)
      .maybeSingle();

    if (!shop) {
      setOrders([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .or(`vendor_id.eq.${shop.id},vendor_id.eq.${shop.slug}`)
      .order('created_at', { ascending: false });

    if (error) {
      setErrorMsg(error.message);
    } else {
      setOrders((data ?? []) as OrderRecord[]);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    if (!supabase) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setUpdatingId(orderId);
    const { error } = await supabase.rpc('vendor_update_order_status', {
      p_order_id: orderId,
      p_new_status: newStatus,
    });
    setUpdatingId(null);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg(`Order status updated to ${newStatus.replace(/_/g, ' ')}.`);
    await loadOrders();
  };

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
          Shop Orders
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.88rem', marginTop: '0.2rem', marginBottom: '1.25rem' }}>
          View and fulfill orders placed specifically for your shop.
        </p>

        {errorMsg && (
          <div role="alert" style={{ backgroundColor: 'var(--lm-red-50)', border: '1px solid #fecaca', color: 'var(--lm-red-600)', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.9rem', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <AlertCircle size={17} /> <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div role="status" style={{ backgroundColor: 'var(--lm-emerald-50)', border: '1px solid #a7f3d0', color: 'var(--lm-emerald-600)', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.9rem', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <CheckCircle2 size={17} /> <span>{successMsg}</span>
          </div>
        )}

        {loading ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>Loading shop orders...</p>
        ) : orders.length === 0 ? (
          <p style={{ color: 'var(--lm-slate-500)', paddingBlock: '1.5rem' }}>
            No orders have been placed for your shop yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {orders.map((ord) => (
              <div
                key={ord.id}
                style={{
                  border: '1px solid var(--lm-slate-200)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.1rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: '1rem',
                }}
              >
                <div style={{ fontSize: '0.88rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong>{ord.order_number}</strong>
                    <span className="badge badge-blue">{ord.payment_method.toUpperCase()} ({ord.payment_status})</span>
                    <span className="badge badge-amber">{ord.order_status}</span>
                  </div>
                  <p style={{ color: 'var(--lm-slate-600)', marginTop: '0.35rem' }}>
                    Deliver to: <strong>{ord.shipping_address.full_name}</strong>,{' '}
                    {ord.shipping_address.house_building}, {ord.shipping_address.street_area},{' '}
                    {ord.shipping_address.city} — {ord.shipping_address.pin_code} (+91{' '}
                    {ord.shipping_address.phone})
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1.05rem' }}>{formatInr(Number(ord.total_inr))}</strong>
                  {ord.order_status !== 'cancelled' && ord.order_status !== 'returned' && (
                    <select
                      aria-label={`Update status for ${ord.order_number}`}
                      value={ord.order_status}
                      disabled={updatingId === ord.id}
                      onChange={(e) => void handleStatusChange(ord.id, e.target.value)}
                      style={{
                        padding: '0.45rem 0.65rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--lm-slate-300)',
                        fontSize: '0.85rem',
                        backgroundColor: 'var(--lm-white)',
                      }}
                    >
                      {NEXT_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </VendorDashboardLayout>
  );
};
