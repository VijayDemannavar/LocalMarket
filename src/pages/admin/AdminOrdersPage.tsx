import React, { useCallback, useEffect, useState } from 'react';
import { AdminDashboardLayout } from './AdminDashboardLayout';
import { supabase } from '../../lib/supabase';
import { formatInr } from '../../utils/formatters';

interface AdminOrderRow {
  id: string;
  order_number: string;
  customer_id: string;
  vendor_name: string;
  total_inr: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  created_at: string;
}

const DELIVERY_STATUSES = [
  'confirmed',
  'processing',
  'packed',
  'ready_for_dispatch',
  'shipped',
  'out_for_delivery',
  'delivered',
  'delivery_failed',
  'returned',
] as const;

export const AdminOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadOrders = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('id, order_number, customer_id, vendor_name, total_inr, payment_method, payment_status, order_status, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setOrders((data as AdminOrderRow[]) || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    if (!supabase) return;
    setUpdatingId(orderId);
    setMessage(null);

    const { error } = await supabase.rpc('admin_update_delivery', {
      p_order_id: orderId,
      p_new_status: newStatus,
      p_delivery_mode: 'delivery_partner',
      p_partner_name: null,
      p_tracking_number: null,
      p_notes: `Updated by admin to ${newStatus.replace(/_/g, ' ')}`,
    });

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({ type: 'success', text: `Order delivery status updated to ${newStatus.replace(/_/g, ' ')}.` });
      await loadOrders();
    }
    setUpdatingId(null);
  };

  return (
    <AdminDashboardLayout>
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
        <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.2rem', color: 'var(--lm-blue-900)' }}>
          Orders & Delivery Management
        </h2>
        <p style={{ margin: 0, color: 'var(--lm-slate-500)', fontSize: '0.9rem' }}>
          Monitor marketplace orders and update delivery statuses.
        </p>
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
          Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--lm-slate-500)' }}>
          No orders found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {orders.map((order) => (
            <div key={order.id} className="card" style={{ padding: '1rem 1.1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
              <div>
                <h3 style={{ margin: '0 0 0.2rem', fontSize: '1rem', color: 'var(--lm-blue-900)' }}>
                  #{order.order_number} · {order.vendor_name}
                </h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--lm-slate-500)' }}>
                  {formatInr(order.total_inr)} · {order.payment_method.toUpperCase()} ({order.payment_status}) ·{' '}
                  Customer: {order.customer_id.slice(0, 8)}… · {new Date(order.created_at).toLocaleDateString('en-IN')}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <select
                  aria-label={`Delivery status for order ${order.order_number}`}
                  className="input"
                  value={order.order_status}
                  disabled={updatingId === order.id || order.order_status === 'cancelled'}
                  onChange={(e) => handleStatusChange(order.id, e.target.value)}
                  style={{ minWidth: '175px' }}
                >
                  {order.order_status === 'cancelled' && <option value="cancelled">cancelled</option>}
                  {DELIVERY_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminDashboardLayout>
  );
};
