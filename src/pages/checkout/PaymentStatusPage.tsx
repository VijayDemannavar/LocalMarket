import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { checkPhonePeStatus } from '../../services/phonepeService';
import { checkPaytmStatus } from '../../services/paytmService';
import { useCart } from '../../context/CartContext';

export const PaymentStatusPage: React.FC = () => {
  const [params] = useSearchParams();
  const { clearCart } = useCart();

  const gateway = params.get('gateway') ?? '';
  const txnId = params.get('txnId') ?? '';

  const [status, setStatus] = useState<'loading' | 'success' | 'pending' | 'failed'>('loading');
  const [message, setMessage] = useState('Verifying payment status with server...');
  const [checkoutGroupId, setCheckoutGroupId] = useState<string | null>(null);
  const [subscriptionId, setSubscriptionId] = useState<string | null>(null);

  useEffect(() => {
    if (!gateway || !txnId) {
      setStatus('failed');
      setMessage('Missing payment reference.');
      return;
    }

    let active = true;

    const verify = async () => {
      if (gateway === 'phonepe') {
        const res = await checkPhonePeStatus(txnId);
        if (!active) return;
        setCheckoutGroupId(res.checkout_group_id);
        setSubscriptionId(res.subscription_id);
        if (res.error) {
          setStatus('failed');
          setMessage(res.error);
        } else if (res.code === 'PAYMENT_SUCCESS') {
          await clearCart();
          setStatus('success');
          setMessage('PhonePe payment verified successfully!');
        } else if (res.code === 'PAYMENT_PENDING') {
          setStatus('pending');
          setMessage('Your PhonePe payment is still pending confirmation.');
        } else {
          setStatus('failed');
          setMessage(`PhonePe payment was not completed (${res.code}).`);
        }
      } else if (gateway === 'paytm') {
        const res = await checkPaytmStatus(txnId);
        if (!active) return;
        setCheckoutGroupId(res.checkout_group_id);
        setSubscriptionId(res.subscription_id);
        if (res.error) {
          setStatus('failed');
          setMessage(res.error);
        } else if (res.result_status === 'TXN_SUCCESS') {
          await clearCart();
          setStatus('success');
          setMessage('Paytm payment verified successfully!');
        } else if (res.result_status === 'PENDING') {
          setStatus('pending');
          setMessage('Your Paytm payment is still pending confirmation.');
        } else {
          setStatus('failed');
          setMessage(`Paytm payment was not completed (${res.result_status}).`);
        }
      } else {
        setStatus('failed');
        setMessage('Unsupported payment gateway.');
      }
    };

    void verify();
    return () => {
      active = false;
    };
  }, [gateway, txnId, clearCart]);

  return (
    <div className="container section" style={{ maxWidth: '580px' }}>
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '2.25rem',
          textAlign: 'center',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        {status === 'loading' && <Clock size={44} color="var(--lm-blue-700)" style={{ marginInline: 'auto' }} />}
        {status === 'success' && <CheckCircle2 size={44} color="var(--lm-emerald-600)" style={{ marginInline: 'auto' }} />}
        {status === 'pending' && <Clock size={44} color="#b45309" style={{ marginInline: 'auto' }} />}
        {status === 'failed' && <XCircle size={44} color="var(--lm-red-600)" style={{ marginInline: 'auto' }} />}

        <h1 className="section-title" style={{ marginTop: '0.85rem', fontSize: '1.5rem' }}>
          {status === 'loading'
            ? 'Checking Payment...'
            : status === 'success'
              ? 'Payment Verified'
              : status === 'pending'
                ? 'Payment Pending'
                : 'Payment Not Completed'}
        </h1>
        <p style={{ color: 'var(--lm-slate-600)', marginTop: '0.5rem', fontSize: '0.94rem' }}>
          {message}
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
          {checkoutGroupId && status === 'success' && (
            <Link to={`/checkout/success/${checkoutGroupId}`} className="btn btn-primary">
              View Order Confirmation
            </Link>
          )}
          {subscriptionId && (
            <Link to="/vendor/subscription" className="btn btn-primary">
              View Subscription Status
            </Link>
          )}
          <Link to="/account/orders" className="btn btn-outline">
            Go to My Orders
          </Link>
        </div>
      </div>
    </div>
  );
};
