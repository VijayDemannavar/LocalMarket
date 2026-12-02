import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { AdminDashboardLayout } from './AdminDashboardLayout';
import { supabase } from '../../lib/supabase';

interface VendorApplicationRow {
  id: string;
  applicant_id: string;
  full_name: string;
  email: string;
  phone: string;
  proposed_shop_name: string;
  shop_description: string | null;
  category_slug: string;
  shop_address: string;
  city: string;
  pin_code: string;
  business_details: string | null;
  gst_or_pan: string | null;
  supporting_document_url: string | null;
  status: 'pending' | 'approved' | 'rejected';
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export const AdminApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<VendorApplicationRow[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadApplications = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    let query = supabase
      .from('vendor_applications')
      .select(
        'id, applicant_id, full_name, email, phone, proposed_shop_name, shop_description, category_slug, shop_address, city, pin_code, business_details, gst_or_pan, supporting_document_url, status, submitted_at, reviewed_at, reviewed_by, rejection_reason, created_at, updated_at'
      )
      .order('created_at', { ascending: false });

    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data, error } = await query;
    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setApplications((data as VendorApplicationRow[]) || []);
    }
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleDecision = async (applicationId: string, decision: 'approved' | 'rejected', reason?: string) => {
    if (!supabase) return;
    setActionId(applicationId);
    setMessage(null);

    const { error } = await supabase.rpc('review_vendor_application', {
      p_application_id: applicationId,
      p_decision: decision,
      p_rejection_reason: decision === 'rejected' ? reason?.trim() || 'Application did not meet marketplace requirements.' : null,
    });

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({
        type: 'success',
        text: `Application ${decision === 'approved' ? 'approved' : 'rejected'} successfully.`,
      });
      setRejectingId(null);
      setRejectionReason('');
      await loadApplications();
    }
    setActionId(null);
  };

  return (
    <AdminDashboardLayout>
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
        <div>
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.2rem', color: 'var(--lm-blue-900)' }}>
            Vendor Applications
          </h2>
          <p style={{ margin: 0, color: 'var(--lm-slate-500)', fontSize: '0.9rem' }}>
            Review seller applications and approve or reject them.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className={`btn btn-sm ${filter === tab ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setFilter(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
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
          Loading vendor applications...
        </div>
      ) : applications.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--lm-slate-500)' }}>
          No {filter === 'all' ? '' : filter} vendor applications found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {applications.map((app) => (
            <div key={app.id} className="card" style={{ padding: '1.1rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.75rem' }}>
                <div>
                  <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.05rem', color: 'var(--lm-blue-900)' }}>
                    {app.proposed_shop_name}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--lm-slate-600)' }}>
                    Applicant: {app.full_name} · {app.email} · {app.phone}
                  </p>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: 'var(--lm-slate-500)' }}>
                    Category: {app.category_slug} · {app.shop_address}, {app.city} - {app.pin_code} · Submitted{' '}
                    {new Date(app.submitted_at || app.created_at).toLocaleDateString('en-IN')}
                  </p>
                  {app.business_details && (
                    <p style={{ margin: '0.35rem 0 0', fontSize: '0.84rem', color: 'var(--lm-slate-600)' }}>
                      Business Details: {app.business_details}
                    </p>
                  )}
                  {app.rejection_reason && (
                    <p style={{ margin: '0.4rem 0 0', fontSize: '0.84rem', color: '#991b1b' }}>
                      Rejection reason: {app.rejection_reason}
                    </p>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      padding: '0.25rem 0.6rem',
                      borderRadius: '999px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      background:
                        app.status === 'approved'
                          ? '#dcfce7'
                          : app.status === 'rejected'
                            ? '#fee2e2'
                            : '#fef3c7',
                      color:
                        app.status === 'approved'
                          ? '#166534'
                          : app.status === 'rejected'
                            ? '#991b1b'
                            : '#92400e',
                    }}
                  >
                    {app.status}
                  </span>

                  {app.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={actionId === app.id}
                        onClick={() => handleDecision(app.id, 'approved')}
                      >
                        <CheckCircle2 size={15} />
                        Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={actionId === app.id}
                        onClick={() => {
                          setRejectingId(app.id);
                          setRejectionReason('');
                        }}
                      >
                        <XCircle size={15} />
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>

              {rejectingId === app.id && (
                <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid var(--lm-slate-200)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <input
                    type="text"
                    className="input"
                    placeholder="Enter rejection reason..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    style={{ flex: '1 1 240px' }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={actionId === app.id}
                    onClick={() => handleDecision(app.id, 'rejected', rejectionReason)}
                  >
                    Confirm Reject
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setRejectingId(null)}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminDashboardLayout>
  );
};
