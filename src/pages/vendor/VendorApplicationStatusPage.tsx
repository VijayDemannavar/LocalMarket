import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, CheckCircle2, XCircle, Bell, ArrowRight, Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { NotificationRecord, VendorApplication } from '../../types/vendor';
import { EmptyState } from '../../components/common/EmptyState';

export const VendorApplicationStatusPage: React.FC = () => {
  const { user } = useAuth();
  const [application, setApplication] = useState<VendorApplication | null>(null);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }

    Promise.all([
      supabase
        .from('vendor_applications')
        .select('*')
        .eq('applicant_id', user.id)
        .order('submitted_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .in('type', ['vendor_application', 'subscription'])
        .order('created_at', { ascending: false })
        .limit(5),
    ]).then(([appRes, notifRes]) => {
      if (appRes.data) setApplication(appRes.data as VendorApplication);
      if (notifRes.data) setNotifications(notifRes.data as NotificationRecord[]);
      setLoading(false);
    });
  }, [user?.id]);

  if (loading) {
    return (
      <div className="container section" style={{ textAlign: 'center', paddingBlock: '4rem' }}>
        <p style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>
          Loading vendor application status...
        </p>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="container section">
        <EmptyState
          title="No Vendor Application Found"
          description="You have not submitted a vendor application yet. Applying is free and requires no upfront payment."
          actionLabel="Apply as a Vendor"
          actionTo="/vendor/apply"
        />
      </div>
    );
  }

  const statusMeta = {
    pending: {
      badge: 'badge-amber',
      icon: Clock,
      color: '#b45309',
      title: 'Application Under Review',
      desc: 'An administrator will review your shop details and supporting information shortly.',
    },
    approved: {
      badge: 'badge-emerald',
      icon: CheckCircle2,
      color: '#059669',
      title: 'Application Approved!',
      desc: 'Your vendor account is active. Proceed to complete your shop onboarding and optional subscription selection.',
    },
    rejected: {
      badge: 'badge-red',
      icon: XCircle,
      color: '#dc2626',
      title: 'Application Not Approved',
      desc: 'Review the rejection reason below and submit an updated application when ready.',
    },
  }[application.status];

  const StatusIcon = statusMeta.icon;

  return (
    <div className="container section" style={{ maxWidth: '760px' }}>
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
          <StatusIcon size={34} color={statusMeta.color} />
          <div>
            <span className={`badge ${statusMeta.badge}`}>{application.status.toUpperCase()}</span>
            <h1 className="section-title" style={{ fontSize: '1.55rem', marginTop: '0.3rem' }}>
              {statusMeta.title}
            </h1>
          </div>
        </div>

        <p style={{ color: 'var(--lm-slate-600)', fontSize: '0.94rem', marginBottom: '1.35rem' }}>
          {statusMeta.desc}
        </p>

        {application.status === 'rejected' && application.rejection_reason && (
          <div
            style={{
              backgroundColor: 'var(--lm-red-50)',
              border: '1px solid #fecaca',
              color: 'var(--lm-red-600)',
              borderRadius: 'var(--radius-md)',
              padding: '0.9rem 1rem',
              fontSize: '0.9rem',
              marginBottom: '1.35rem',
            }}
          >
            <strong>Rejection Reason:</strong> {application.rejection_reason}
          </div>
        )}

        <div
          style={{
            backgroundColor: 'var(--lm-slate-50)',
            border: '1px solid var(--lm-slate-200)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.15rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '0.85rem',
            fontSize: '0.88rem',
          }}
        >
          <div>
            <span style={{ color: 'var(--lm-slate-500)', display: 'block' }}>Proposed Shop</span>
            <strong>{application.proposed_shop_name}</strong>
          </div>
          <div>
            <span style={{ color: 'var(--lm-slate-500)', display: 'block' }}>Location</span>
            <strong>{application.city} — {application.pin_code}</strong>
          </div>
          <div>
            <span style={{ color: 'var(--lm-slate-500)', display: 'block' }}>Submitted On</span>
            <strong>{new Date(application.submitted_at).toLocaleDateString('en-IN')}</strong>
          </div>
          <div>
            <span style={{ color: 'var(--lm-slate-500)', display: 'block' }}>Reviewed On</span>
            <strong>
              {application.reviewed_at
                ? new Date(application.reviewed_at).toLocaleDateString('en-IN')
                : 'Pending review'}
            </strong>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginTop: '1.5rem' }}>
          {application.status === 'approved' && (
            <>
              <Link to="/vendor/onboarding" className="btn btn-primary">
                <Store size={16} />
                <span>Complete Shop Onboarding</span>
                <ArrowRight size={15} />
              </Link>
              <Link to="/vendor/subscription" className="btn btn-outline">
                Optional Subscription Status
              </Link>
            </>
          )}
          {application.status === 'rejected' && (
            <Link to="/vendor/apply" className="btn btn-primary">
              Submit Updated Application
            </Link>
          )}
          <Link to="/account" className="btn btn-ghost">
            Back to My Account
          </Link>
        </div>

        {notifications.length > 0 && (
          <div style={{ marginTop: '2rem', paddingTop: '1.25rem', borderTop: '1px solid var(--lm-slate-200)' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.75rem' }}>
              <Bell size={16} color="var(--lm-blue-700)" />
              <span>Status Notifications</span>
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {notifications.map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: '0.75rem 0.9rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--lm-slate-200)',
                    fontSize: '0.86rem',
                  }}
                >
                  <strong>{n.title}</strong>
                  <p style={{ color: 'var(--lm-slate-600)', marginTop: '0.2rem' }}>{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
