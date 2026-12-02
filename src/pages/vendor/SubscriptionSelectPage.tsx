import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, CreditCard, Info, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import {
  isRazorpayConfigured,
  loadRazorpayScript,
  RAZORPAY_KEY_ID,
} from '../../lib/razorpay';

export const SubscriptionSelectPage: React.FC = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubscribe = async () => {
    setErrorMsg(null);
    if (!supabase || !user) return;

    setSubmitting(true);
    // 1. Create/transition subscription to 'pending_payment' via secure RPC
    const { data: reqData, error: reqErr } = await supabase.rpc('request_optional_subscription');

    if (reqErr || !reqData?.subscription_id) {
      setSubmitting(false);
      setErrorMsg(reqErr?.message ?? 'Could not initialize optional subscription request.');
      return;
    }

    if (reqData.status === 'paid_pending_approval' || reqData.status === 'active') {
      setSubmitting(false);
      navigate('/vendor/subscription', { replace: true });
      return;
    }

    if (!isRazorpayConfigured) {
      setSubmitting(false);
      setErrorMsg(
        'Subscription request saved as pending_payment. Razorpay is not configured yet (add VITE_RAZORPAY_KEY_ID and deploy create-subscription-order Edge Function to complete Test Mode payment).'
      );
      return;
    }

    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      setSubmitting(false);
      setErrorMsg('Failed to load Razorpay Checkout SDK.');
      return;
    }

    const { data: orderData, error: orderErr } = await supabase.functions.invoke(
      'create-subscription-order',
      { body: { subscription_id: reqData.subscription_id } }
    );

    if (orderErr || !orderData?.razorpay_order_id) {
      setSubmitting(false);
      setErrorMsg(
        orderErr?.message ??
          'Unable to create Razorpay subscription order. Ensure create-subscription-order Edge Function is deployed.'
      );
      return;
    }

    const rzp = new window.Razorpay({
      key: orderData.key_id ?? RAZORPAY_KEY_ID,
      amount: orderData.amount_paise,
      currency: 'INR',
      name: 'LOCAL MARKET',
      description: 'Optional Annual Vendor Plan (12 Months)',
      order_id: orderData.razorpay_order_id,
      prefill: {
        name: profile?.full_name ?? '',
        email: profile?.email ?? user.email ?? '',
        contact: profile?.phone ?? '',
      },
      theme: { color: '#1d4ed8' },
      handler: async (response) => {
        const { error: verifyErr } = await supabase!.functions.invoke('verify-razorpay-payment', {
          body: {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          },
        });
        setSubmitting(false);
        if (verifyErr) {
          setErrorMsg(verifyErr.message);
          return;
        }
        navigate('/vendor/subscription', { replace: true });
      },
      modal: {
        ondismiss: () => {
          setSubmitting(false);
          setErrorMsg('Payment was cancelled before completion. Your subscription remains pending_payment.');
        },
      },
    });

    rzp.open();
  };

  return (
    <div className="container section" style={{ maxWidth: '680px' }}>
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <Link to="/vendor/onboarding" className="section-link" style={{ fontSize: '0.84rem', marginBottom: '0.75rem' }}>
          <ArrowLeft size={14} /> Back to Shop Onboarding
        </Link>

        <span className="badge badge-amber">Optional Upgrade • ₹999 / Year</span>
        <h1 className="section-title" style={{ marginTop: '0.5rem', fontSize: '1.65rem' }}>
          Optional Annual Vendor Subscription
        </h1>
        <p style={{ color: 'var(--lm-slate-600)', fontSize: '0.94rem', marginTop: '0.35rem' }}>
          This plan is completely <strong>optional</strong>. Your approved vendor account and shop
          onboarding do not require subscribing. If you opt in, the 12-month validity begins only
          after both payment verification and administrator approval.
        </p>

        {errorMsg && (
          <div role="alert" style={{ backgroundColor: 'var(--lm-red-50)', border: '1px solid #fecaca', color: 'var(--lm-red-600)', borderRadius: 'var(--radius-md)', padding: '0.8rem 0.95rem', fontSize: '0.88rem', display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <div
          style={{
            border: '2px solid var(--lm-blue-600)',
            borderRadius: 'var(--radius-xl)',
            padding: '1.5rem',
            marginTop: '1.5rem',
            backgroundColor: 'var(--lm-blue-50)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
            <span style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--lm-blue-900)' }}>₹999</span>
            <span style={{ color: 'var(--lm-slate-600)', fontWeight: 600 }}>/ 12 months (Optional)</span>
          </div>

          <ul style={{ listStyle: 'none', padding: 0, margin: '1rem 0', display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.9rem' }}>
            {[
              '12-month validity starting only upon Admin approval',
              'Priority placement in Featured Local Shops',
              'Promotional coupon & seasonal campaign eligibility',
              'No automatic recurring charges',
            ].map((item) => (
              <li key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <CheckCircle2 size={16} color="var(--lm-emerald-600)" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.82rem', color: 'var(--lm-blue-900)', marginBottom: '1.15rem' }}>
            <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Clicking below will never auto-charge you; it opens Razorpay Test Mode checkout if
              configured, or records an optional request.
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting}
              onClick={handleSubscribe}
            >
              <CreditCard size={16} />
              <span>{submitting ? 'Preparing...' : 'Opt In & Pay ₹999 (Optional)'}</span>
            </button>
            <Link to="/vendor/subscription" className="btn btn-outline">
              Skip for Now (Keep Optional)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
