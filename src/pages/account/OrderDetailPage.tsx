import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  XCircle,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Store,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { OrderItemRecord, OrderRecord } from '../../types/orders';
import { DeliveryHistoryRecord, DeliveryRecord } from '../../types/support';
import { formatInr } from '../../utils/formatters';
import { AccountLayout } from './AccountLayout';
import { EmptyState } from '../../components/common/EmptyState';

const TIMELINE_STEPS = [
  'pending',
  'confirmed',
  'processing',
  'packed',
  'ready_for_dispatch',
  'shipped',
  'out_for_delivery',
  'delivered',
];

export const OrderDetailPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const { user } = useAuth();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [delivery, setDelivery] = useState<DeliveryRecord | null>(null);
  const [deliveryHistory, setDeliveryHistory] = useState<DeliveryHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!supabase || !user?.id || !orderId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: orderRow, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .eq('customer_id', user.id)
      .maybeSingle();

    if (error) {
      setErrorMsg(error.message);
      setLoading(false);
      return;
    }

    if (!orderRow) {
      setOrder(null);
      setLoading(false);
      return;
    }

    const [itemRes, delivRes, histRes] = await Promise.all([
      supabase.from('order_items').select('*').eq('order_id', orderRow.id),
      supabase.from('deliveries').select('*').eq('order_id', orderRow.id).maybeSingle(),
      supabase
        .from('delivery_history')
        .select('*')
        .eq('order_id', orderRow.id)
        .order('created_at', { ascending: true }),
    ]);

    setOrder({
      ...(orderRow as OrderRecord),
      order_items: (itemRes.data ?? []) as OrderItemRecord[],
    });
    setDelivery((delivRes.data as DeliveryRecord) ?? null);
    setDeliveryHistory((histRes.data ?? []) as DeliveryHistoryRecord[]);
    setLoading(false);
  }, [orderId, user?.id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const handleCancelOrder = async () => {
    if (!supabase || !order) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);
    const { error } = await supabase.rpc('cancel_customer_order', {
      p_order_id: order.id,
      p_reason: reason.trim() || 'Cancelled by customer',
    });
    setBusy(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg('Order cancelled and stock restored.');
    setReason('');
    await loadOrder();
  };

  const handleRequestRefund = async () => {
    if (!supabase || !order) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);
    const { error } = await supabase.rpc('request_order_refund', {
      p_order_id: order.id,
      p_reason: reason.trim() || 'Refund requested by customer',
    });
    setBusy(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg('Refund request submitted for administrator review.');
    setReason('');
    await loadOrder();
  };

  if (loading) {
    return (
      <AccountLayout>
        <p style={{ color: 'var(--lm-slate-500)' }}>Loading order details...</p>
      </AccountLayout>
    );
  }

  if (!order) {
    return (
      <AccountLayout>
        <EmptyState
          title="Order Not Found"
          description="We could not find this order in your account."
          actionLabel="Back to My Orders"
          actionTo="/account/orders"
        />
      </AccountLayout>
    );
  }

  const canCancel = order.order_status === 'pending' || order.order_status === 'confirmed';
  const canRequestRefund =
    order.payment_status === 'paid' &&
    order.refund_request_status === 'none' &&
    order.order_status !== 'pending';

  const currentStepIdx = TIMELINE_STEPS.indexOf(order.order_status);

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
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <Link to="/account/orders" className="section-link" style={{ fontSize: '0.84rem', marginBottom: '0.35rem' }}>
              <ArrowLeft size={14} /> Back to My Orders
            </Link>
            <h1 className="section-title" style={{ fontSize: '1.45rem' }}>
              Order {order.order_number}
            </h1>
            <p style={{ fontSize: '0.86rem', color: 'var(--lm-slate-500)', marginTop: '0.2rem' }}>
              Placed on {new Date(order.created_at).toLocaleString('en-IN')} • Vendor:{' '}
              <strong>{order.vendor_name}</strong>
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
            <Printer size={15} />
            <span>Print Invoice</span>
          </button>
        </div>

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

        {/* Order Status Timeline */}
        {order.order_status !== 'cancelled' && order.order_status !== 'returned' ? (
          <div style={{ marginBottom: '1.5rem', padding: '1rem', backgroundColor: 'var(--lm-slate-50)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--lm-slate-200)' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--lm-slate-700)' }}>
              Order Progress
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {TIMELINE_STEPS.map((step, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <span
                    key={step}
                    className={`badge ${done ? 'badge-emerald' : ''}`}
                    style={!done ? { backgroundColor: 'var(--lm-slate-200)', color: 'var(--lm-slate-500)' } : undefined}
                  >
                    {step.replace(/_/g, ' ')}
                  </span>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ marginBottom: '1.5rem', padding: '0.9rem 1rem', backgroundColor: 'var(--lm-red-50)', borderRadius: 'var(--radius-md)', color: 'var(--lm-red-600)', fontSize: '0.88rem' }}>
            <strong>Status: {order.order_status.toUpperCase()}</strong>
            {order.cancellation_reason ? ` — ${order.cancellation_reason}` : ''}
          </div>
        )}

        {/* Invoice / Receipt Details */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--lm-slate-200)', fontSize: '0.86rem' }}>
            <strong style={{ display: 'block', marginBottom: '0.35rem' }}>Shipping Address</strong>
            {order.shipping_address.full_name}
            <br />
            {order.shipping_address.house_building}, {order.shipping_address.street_area}
            <br />
            {order.shipping_address.city}, {order.shipping_address.state} — {order.shipping_address.pin_code}
            <br />
            +91 {order.shipping_address.phone}
          </div>

          <div style={{ padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--lm-slate-200)', fontSize: '0.86rem' }}>
            <strong style={{ display: 'block', marginBottom: '0.35rem' }}>Payment &amp; Invoice</strong>
            Method: <strong>{order.payment_method.toUpperCase()}</strong>
            <br />
            Payment Status: <strong>{order.payment_status.toUpperCase()}</strong>
            <br />
            Refund Status: <strong>{order.refund_request_status.toUpperCase()}</strong>
            <br />
            Checkout Ref: <code>{order.checkout_group_id.slice(0, 8).toUpperCase()}</code>
          </div>
        </div>

        {/* Delivery Tracking & History */}
        {(delivery || deliveryHistory.length > 0) && (
          <div style={{ marginBottom: '1.5rem', padding: '1rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--lm-slate-200)', backgroundColor: 'var(--lm-white)' }}>
            <h2 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              Delivery Tracking
            </h2>
            {delivery && (
              <p style={{ fontSize: '0.86rem', color: 'var(--lm-slate-600)', marginBottom: '0.75rem' }}>
                Mode: <strong>{delivery.delivery_mode === 'self_delivery' ? 'Vendor Self-Delivery' : 'Delivery Partner'}</strong>
                {delivery.partner_name ? ` • Partner: ${delivery.partner_name}` : ''}
                {delivery.tracking_number ? ` • Tracking #: ${delivery.tracking_number}` : ''}
              </p>
            )}
            {deliveryHistory.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.84rem' }}>
                {deliveryHistory.map((h) => (
                  <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', borderBottom: '1px solid var(--lm-slate-100)', paddingBottom: '0.35rem' }}>
                    <span>
                      <strong style={{ textTransform: 'capitalize' }}>{h.status.replace(/_/g, ' ')}</strong>
                      {h.notes ? ` — ${h.notes}` : ''}
                    </span>
                    <span style={{ color: 'var(--lm-slate-400)', whiteSpace: 'nowrap' }}>
                      {new Date(h.created_at).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Line Items */}
        <div style={{ border: '1px solid var(--lm-slate-200)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', marginBottom: '1.5rem' }}>
          <div style={{ backgroundColor: 'var(--lm-blue-50)', padding: '0.7rem 1rem', fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--lm-blue-800)' }}>
            <Store size={15} /> {order.vendor_name}
          </div>
          <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {(order.order_items ?? []).map((item) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem' }}>
                <span>
                  {item.product_name} × <strong>{item.quantity}</strong> ({formatInr(Number(item.unit_price_inr))})
                </span>
                <strong>{formatInr(Number(item.line_total_inr))}</strong>
              </div>
            ))}
            <div style={{ borderTop: '1px solid var(--lm-slate-200)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.88rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal</span>
                <span>{formatInr(Number(order.subtotal_inr))}</span>
              </div>
              {Number(order.discount_inr) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--lm-emerald-600)' }}>
                  <span>Discount ({order.coupon_code})</span>
                  <span>−{formatInr(Number(order.discount_inr))}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Delivery Fee</span>
                <span>{Number(order.delivery_fee_inr) === 0 ? 'Free' : formatInr(Number(order.delivery_fee_inr))}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.05rem', paddingTop: '0.35rem' }}>
                <span>Total</span>
                <span>{formatInr(Number(order.total_inr))}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Cancel / Refund Request Controls */}
        {(canCancel || canRequestRefund) && (
          <div style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--lm-slate-50)', border: '1px solid var(--lm-slate-200)' }}>
            <h2 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '0.6rem' }}>
              Order Actions
            </h2>
            <input
              type="text"
              placeholder="Optional reason for cancellation or refund request..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={{
                width: '100%',
                padding: '0.55rem 0.8rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--lm-slate-300)',
                fontSize: '0.88rem',
                marginBottom: '0.75rem',
              }}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              {canCancel && (
                <button type="button" className="btn btn-outline btn-sm" style={{ color: 'var(--lm-red-600)' }} disabled={busy} onClick={handleCancelOrder}>
                  <XCircle size={15} />
                  <span>{busy ? 'Processing...' : 'Cancel Order'}</span>
                </button>
              )}
              {canRequestRefund && (
                <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={handleRequestRefund}>
                  <RotateCcw size={15} />
                  <span>{busy ? 'Submitting...' : 'Request Refund'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </AccountLayout>
  );
};
