import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, XCircle, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { VendorSubscription } from '../../types/vendor';

export const SubscriptionStatusPage: React.FC = () => {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<VendorSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadSubscription = useCallback(async () => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('vendor_subscriptions')
      .select('*')
      .eq('vendor_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      setErrorMsg(error.message);
    } else {
      setSubscription((data as VendorSubscription) ?? null);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadSubscription();
  }, [loadSubscription]);

  const handleCancel = async () => {
    if (!supabase || !subscription) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);
    const { error } = await supabase.rpc('cancel_vendor_subscription', {
      p_subscription_id: subscription.id,
    });
    setBusy(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg('Optional subscription cancelled.');
    await loadSubscription();
  };

  if (loading) {
    return (
      <div className="container section" style={{ textAlign: 'center', paddingBlock: '4rem' }}>
        <p style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>
          Loading subscription status...
        </p>
      </div>
    );
  }

  const canOptIn =
    !subscription ||
    ['not_requested', 'pending_payment', 'rejected', 'expired', 'cancelled'].includes(
      subscription.status
    );

  const canCancel =
    subscription &&
    ['pending_payment', 'active'].includes(subscription.status);

  return (
    <div className="container section" style={{ maxWidth: '720px' }}>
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

        <h1 className="section-title" style={{ fontSize: '1.6rem' }}>
          Optional Subscription Status
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.92rem', marginTop: '0.25rem', marginBottom: '1.35rem' }}>
          Your ₹999/year optional subscription is tracked independently from your vendor approval.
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

        <div
          style={{
            backgroundColor: 'var(--lm-slate-50)',
            border: '1px solid var(--lm-slate-200)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.25rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '1rem',
            fontSize: '0.88rem',
          }}
        >
          <div>
            <span style={{ color: 'var(--lm-slate-500)', display: 'block' }}>Subscription Status</span>
            <span className="badge badge-blue" style={{ marginTop: '0.25rem' }}>
              {(subscription?.status ?? 'not_requested').replace(/_/g, ' ').toUpperCase()}
            </span>
          </div>
          <div>
            <span style={{ color: 'var(--lm-slate-500)', display: 'block' }}>Plan Price</span>
            <strong>₹{subscription?.amount_inr ?? 999} / 12 months</strong>
          </div>
          <div>
            <span style={{ color: 'var(--lm-slate-500)', display: 'block' }}>Start Date</span>
            <strong>
              {subscription?.starts_at
                ? new Date(subscription.starts_at).toLocaleDateString('en-IN')
                : 'Not activated'}
            </strong>
          </div>
          <div>
            <span style={{ color: 'var(--lm-slate-500)', display: 'block' }}>Expiry Date</span>
            <strong>
              {subscription?.ends_at
                ? new Date(subscription.ends_at).toLocaleDateString('en-IN')
                : '—'}
            </strong>
          </div>
          <div>
            <span style={{ color: 'var(--lm-slate-500)', display: 'block' }}>Payment Reference</span>
            <code>{subscription?.payment_reference ?? 'None'}</code>
          </div>
          <div>
            <span style={{ color: 'var(--lm-slate-500)', display: 'block' }}>Admin Approval</span>
            <strong>
              {subscription?.approved_at
                ? `Approved ${new Date(subscription.approved_at).toLocaleDateString('en-IN')}`
                : 'Not yet approved'}
            </strong>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginTop: '1.5rem' }}>
          {canOptIn && (
            <Link to="/vendor/subscription/select" className="btn btn-primary">
              <Sparkles size={16} />
              <span>
                {subscription?.status === 'pending_payment'
                  ? 'Complete ₹999 Payment'
                  : 'Opt In to ₹999/yr Plan'}
              </span>
            </Link>
          )}
          {canCancel && (
            <button type="button" className="btn btn-outline" style={{ color: 'var(--lm-red-600)' }} disabled={busy} onClick={handleCancel}>
              <XCircle size={16} />
              <span>{busy ? 'Cancelling...' : 'Cancel Subscription'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
