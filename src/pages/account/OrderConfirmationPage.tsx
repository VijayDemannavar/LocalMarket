import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Store, ArrowRight, Package, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { OrderItemRecord, OrderRecord } from '../../types/orders';
import { formatInr } from '../../utils/formatters';
import { EmptyState } from '../../components/common/EmptyState';

export const OrderConfirmationPage: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;

    const cleanGroupId = groupId?.trim() ?? '';
    if (!supabase || !user?.id || !cleanGroupId) {
      setLoading(false);
      return;
    }

    let active = true;

    const fetchOrderGroup = async () => {
      const client = supabase;
      if (!client) return;

      setLoading(true);
      setErrorMsg(null);

      // Query orders directly by checkout_group_id and authenticated customer_id
      const { data: orderRows, error: ordersErr } = await client
        .from('orders')
        .select('*')
        .eq('checkout_group_id', cleanGroupId)
        .eq('customer_id', user.id)
        .order('created_at', { ascending: true });

      if (!active) return;

      if (ordersErr) {
        setErrorMsg(ordersErr.message);
        setOrders([]);
        setLoading(false);
        return;
      }

      const baseOrders = (orderRows ?? []) as OrderRecord[];
      if (baseOrders.length === 0) {
        setOrders([]);
        setLoading(false);
        return;
      }

      // Fetch order_items separately so an embedded join/schema-cache issue never hides the order
      const orderIds = baseOrders.map((o) => o.id);
      const { data: itemRows } = await client
        .from('order_items')
        .select('*')
        .in('order_id', orderIds);

      if (!active) return;

      const itemsByOrder = new Map<string, OrderItemRecord[]>();
      for (const row of (itemRows ?? []) as OrderItemRecord[]) {
        const list = itemsByOrder.get(row.order_id) ?? [];
        list.push(row);
        itemsByOrder.set(row.order_id, list);
      }

      setOrders(
        baseOrders.map((ord) => ({
          ...ord,
          order_items: itemsByOrder.get(ord.id) ?? [],
        }))
      );
      setLoading(false);
    };

    void fetchOrderGroup();
    return () => {
      active = false;
    };
  }, [groupId, user?.id, authLoading]);

  if (loading || authLoading) {
    return (
      <div className="container section" style={{ textAlign: 'center', paddingBlock: '4rem' }}>
        <p style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>Loading order confirmation...</p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="container section" style={{ maxWidth: '640px' }}>
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--lm-red-50)',
            border: '1px solid #fecaca',
            color: 'var(--lm-red-600)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.25rem',
            display: 'flex',
            gap: '0.75rem',
            alignItems: 'flex-start',
          }}
        >
          <AlertCircle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Could not load order confirmation</strong>
            <p style={{ marginTop: '0.3rem', fontSize: '0.9rem' }}>{errorMsg}</p>
            <Link to="/account/orders" className="btn btn-outline btn-sm" style={{ marginTop: '0.85rem' }}>
              Go to My Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="container section">
        <EmptyState
          title="Order Group Not Found"
          description="We could not locate orders for this checkout reference."
          actionLabel="Go to My Orders"
          actionTo="/account/orders"
        />
      </div>
    );
  }

  const grandTotal = orders.reduce((sum, o) => sum + Number(o.total_inr), 0);
  const firstOrder = orders[0];

  return (
    <div className="container section" style={{ maxWidth: '820px' }}>
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1rem' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--lm-emerald-50)',
              color: 'var(--lm-emerald-600)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <CheckCircle2 size={28} />
          </div>
          <div>
            <h1 className="section-title" style={{ fontSize: '1.6rem' }}>
              Order Confirmed!
            </h1>
            <p style={{ color: 'var(--lm-slate-600)', fontSize: '0.92rem' }}>
              Checkout Reference: <code>{groupId?.slice(0, 8).toUpperCase()}</code> •{' '}
              {orders.length} vendor order{orders.length > 1 ? 's' : ''} created • Total{' '}
              <strong>{formatInr(grandTotal)}</strong>
            </p>
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'var(--lm-slate-50)',
            border: '1px solid var(--lm-slate-200)',
            borderRadius: 'var(--radius-lg)',
            padding: '1rem',
            marginBottom: '1.5rem',
            fontSize: '0.88rem',
          }}
        >
          <strong>Delivering To:</strong> {firstOrder.shipping_address.full_name},{' '}
          {firstOrder.shipping_address.house_building}, {firstOrder.shipping_address.street_area},{' '}
          {firstOrder.shipping_address.city}, {firstOrder.shipping_address.state} —{' '}
          {firstOrder.shipping_address.pin_code} (+91 {firstOrder.shipping_address.phone})
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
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
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
                  <Store size={16} color="var(--lm-blue-700)" />
                  <span>{ord.vendor_name}</span>
                  <span className="badge badge-blue">{ord.order_number}</span>
                </div>
                <p style={{ fontSize: '0.84rem', color: 'var(--lm-slate-600)', marginTop: '0.3rem' }}>
                  {ord.order_items?.length ?? 0} item(s) • Payment:{' '}
                  <strong>{ord.payment_method.toUpperCase()}</strong> ({ord.payment_status}) •
                  Status: <strong>{ord.order_status}</strong>
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <strong style={{ fontSize: '1.05rem' }}>{formatInr(Number(ord.total_inr))}</strong>
                <Link to={`/account/orders/${ord.id}`} className="btn btn-outline btn-sm">
                  <span>View Order</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginTop: '1.75rem' }}>
          <Link to="/account/orders" className="btn btn-primary">
            <Package size={16} />
            <span>View All My Orders</span>
          </Link>
          <Link to="/products" className="btn btn-outline">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};
