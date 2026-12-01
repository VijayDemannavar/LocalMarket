import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Store, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { OrderItemRecord, OrderRecord } from '../../types/orders';
import { formatInr } from '../../utils/formatters';
import { AccountLayout } from './AccountLayout';

export const AccountOrdersPage: React.FC = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }

    let active = true;
    const loadOrders = async () => {
      const client = supabase;
      if (!client) return;

      const { data: orderRows, error } = await client
        .from('orders')
        .select('*')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      const baseOrders = (orderRows ?? []) as OrderRecord[];
      if (baseOrders.length === 0) {
        setOrders([]);
        setLoading(false);
        return;
      }

      const { data: itemRows } = await client
        .from('order_items')
        .select('*')
        .in('order_id', baseOrders.map((o) => o.id));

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

    void loadOrders();
    return () => {
      active = false;
    };
  }, [user?.id]);

  // Group customer orders under their original checkout_group_id
  const groupedCheckouts = useMemo(() => {
    const groups = new Map<string, OrderRecord[]>();
    for (const ord of orders) {
      const list = groups.get(ord.checkout_group_id) ?? [];
      list.push(ord);
      groups.set(ord.checkout_group_id, list);
    }
    return Array.from(groups.entries());
  }, [orders]);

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
        <h1 className="section-title" style={{ fontSize: '1.5rem' }}>
          My Orders
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.9rem', marginTop: '0.2rem', marginBottom: '1.5rem' }}>
          Orders are grouped by checkout session and split per vendor for independent fulfillment.
        </p>

        {errorMsg && (
          <div
            role="alert"
            style={{
              backgroundColor: 'var(--lm-red-50)',
              border: '1px solid #fecaca',
              color: 'var(--lm-red-600)',
              borderRadius: 'var(--radius-md)',
              padding: '0.75rem 0.9rem',
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1rem',
            }}
          >
            <AlertCircle size={17} />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>Loading your orders...</p>
        ) : groupedCheckouts.length === 0 ? (
          <div style={{ textAlign: 'center', paddingBlock: '2.5rem' }}>
            <Package size={44} color="var(--lm-slate-300)" style={{ marginInline: 'auto' }} />
            <p style={{ fontWeight: 700, marginTop: '0.75rem' }}>No orders placed yet</p>
            <Link to="/products" className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }}>
              Start Shopping
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {groupedCheckouts.map(([groupId, groupOrders]) => {
              const groupTotal = groupOrders.reduce((s, o) => s + Number(o.total_inr), 0);
              const placedDate = new Date(groupOrders[0].created_at).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });

              return (
                <div
                  key={groupId}
                  style={{
                    border: '1px solid var(--lm-slate-200)',
                    borderRadius: 'var(--radius-lg)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: 'var(--lm-slate-50)',
                      padding: '0.75rem 1.1rem',
                      borderBottom: '1px solid var(--lm-slate-200)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      fontSize: '0.84rem',
                    }}
                  >
                    <span>
                      <strong>Checkout #{groupId.slice(0, 8).toUpperCase()}</strong> • Placed{' '}
                      {placedDate}
                    </span>
                    <span>
                      Total Paid/Due: <strong>{formatInr(groupTotal)}</strong>
                    </span>
                  </div>

                  <div style={{ padding: '0.9rem 1.1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {groupOrders.map((ord) => (
                      <div
                        key={ord.id}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                          paddingBottom: '0.75rem',
                          borderBottom: '1px solid var(--lm-slate-100)',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                            <Store size={15} color="var(--lm-blue-700)" />
                            <strong>{ord.vendor_name}</strong>
                            <span className="badge badge-blue">{ord.order_number}</span>
                            <span
                              className={`badge ${
                                ord.order_status === 'cancelled'
                                  ? 'badge-red'
                                  : ord.order_status === 'delivered'
                                    ? 'badge-emerald'
                                    : 'badge-amber'
                              }`}
                            >
                              {ord.order_status}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--lm-slate-500)', marginTop: '0.25rem' }}>
                            {ord.order_items?.length ?? 0} item(s) •{' '}
                            {ord.payment_method.toUpperCase()} ({ord.payment_status})
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                          <strong>{formatInr(Number(ord.total_inr))}</strong>
                          <Link to={`/account/orders/${ord.id}`} className="btn btn-outline btn-sm">
                            <span>Details &amp; Invoice</span>
                            <ArrowRight size={13} />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AccountLayout>
  );
};
