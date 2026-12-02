import React, { useCallback, useEffect, useState } from 'react';
import { Star, MessageSquareReply, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';
import { VendorDashboardLayout } from './VendorDashboardLayout';

interface ReviewRow {
  id: string;
  author_name: string;
  rating: number;
  comment: string;
  vendor_reply: string | null;
  created_at: string;
}

export const VendorReviewsPage: React.FC = () => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: shop } = await supabase
      .from('shops')
      .select('id')
      .eq('vendor_id', user.id)
      .maybeSingle();

    if (!shop) {
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from('product_reviews')
      .select('*')
      .eq('shop_id', shop.id)
      .order('created_at', { ascending: false });

    setReviews((data ?? []) as ReviewRow[]);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const handleReply = async (reviewId: string) => {
    const reply = (replyDrafts[reviewId] ?? '').trim();
    if (!reply || !supabase) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await supabase.rpc('reply_to_product_review', {
      p_review_id: reviewId,
      p_reply: reply,
    });

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg('Reply posted.');
    await loadReviews();
  };

  return (
    <VendorDashboardLayout>
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '1.5rem',
        }}
      >
        <h1 className="section-title" style={{ fontSize: '1.5rem' }}>
          Customer Reviews &amp; Ratings
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.88rem', marginTop: '0.2rem', marginBottom: '1.25rem' }}>
          View customer feedback for your shop and post official vendor replies.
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

        {loading ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>No customer reviews yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {reviews.map((rev) => (
              <div
                key={rev.id}
                style={{
                  border: '1px solid var(--lm-slate-200)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{rev.author_name}</strong>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 700 }}>
                    <Star size={14} fill="#f59e0b" color="#f59e0b" /> {rev.rating}.0
                  </span>
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--lm-slate-700)', marginTop: '0.4rem' }}>{rev.comment}</p>

                {rev.vendor_reply ? (
                  <div style={{ marginTop: '0.65rem', padding: '0.65rem 0.85rem', backgroundColor: 'var(--lm-blue-50)', borderRadius: 'var(--radius-md)', fontSize: '0.85rem' }}>
                    <strong>Your Reply:</strong> {rev.vendor_reply}
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                    <input
                      type="text"
                      placeholder="Write a public vendor reply..."
                      value={replyDrafts[rev.id] ?? ''}
                      onChange={(e) => setReplyDrafts({ ...replyDrafts, [rev.id]: e.target.value })}
                      style={{ flex: 1, padding: '0.48rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--lm-slate-300)', fontSize: '0.86rem' }}
                    />
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleReply(rev.id)}>
                      <MessageSquareReply size={14} /> Reply
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </VendorDashboardLayout>
  );
};
