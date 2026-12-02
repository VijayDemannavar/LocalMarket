import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, CreditCard, Info, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { createPhonePePayment, isPhonePeEnabled } from '../../services/phonepeService';
import { initiatePaytmTransaction, isPaytmEnabled } from '../../services/paytmService';

export const SubscriptionSelectPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [gateway, setGateway] = useState<'phonepe' | 'paytm'>('phonepe');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubscribe = async () => {
    setErrorMsg(null);
    if (!supabase || !user) return;

    if (gateway === 'phonepe' && !isPhonePeEnabled) {
      setErrorMsg(
        'PhonePe is not enabled yet. Set VITE_PHONEPE_ENABLED=true and configure PhonePe v2 OAuth secrets in Supabase Edge Functions.'
      );
      return;
    }

    if (gateway === 'paytm' && !isPaytmEnabled) {
      setErrorMsg(
        'Paytm is not enabled yet. Set VITE_PAYTM_ENABLED=true and configure Paytm merchant secrets in Supabase Edge Functions.'
      );
      return;
    }

    setSubmitting(true);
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

    if (gateway === 'phonepe') {
      const { data: ppData, error: ppErr } = await createPhonePePayment({
        purpose: 'vendor_subscription',
        subscription_id: reqData.subscription_id,
        redirect_url: `${window.location.origin}/payment/status?gateway=phonepe`,
      });
      setSubmitting(false);

      if (ppErr || !ppData?.redirect_url) {
        setErrorMsg(ppErr ?? 'Failed to start PhonePe subscription payment.');
        return;
      }
      window.location.href = ppData.redirect_url;
      return;
    }

    const { data: ptmData, error: ptmErr } = await initiatePaytmTransaction({
      purpose: 'vendor_subscription',
      subscription_id: reqData.subscription_id,
    });
    setSubmitting(false);

    if (ptmErr || !ptmData) {
      setErrorMsg(ptmErr ?? 'Failed to start Paytm subscription payment.');
      return;
    }

    navigate(`/payment/status?gateway=paytm&txnId=${encodeURIComponent(ptmData.order_id)}`, {
      replace: true,
    });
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

          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, cursor: 'pointer' }}>
              <input type="radio" name="sub-gw" checked={gateway === 'phonepe'} onChange={() => setGateway('phonepe')} />
              <span>Pay via PhonePe</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, cursor: 'pointer' }}>
              <input type="radio" name="sub-gw" checked={gateway === 'paytm'} onChange={() => setGateway('paytm')} />
              <span>Pay via Paytm</span>
            </label>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.82rem', color: 'var(--lm-blue-900)', marginBottom: '1.15rem' }}>
            <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Clicking below will never auto-charge you; it initiates a PhonePe or Paytm payment if
              merchant credentials are configured, or records an optional request.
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
              <span>{submitting ? 'Preparing...' : `Opt In & Pay ₹999 via ${gateway === 'phonepe' ? 'PhonePe' : 'Paytm'}`}</span>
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
