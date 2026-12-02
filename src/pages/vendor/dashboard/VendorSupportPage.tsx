import React, { useCallback, useEffect, useState } from 'react';
import { LifeBuoy, Send, AlertCircle } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';
import { SupportTicket, SupportTicketMessage } from '../../../types/support';
import { VendorDashboardLayout } from './VendorDashboardLayout';

export const VendorSupportPage: React.FC = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<SupportTicketMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadVendorTickets = useCallback(async () => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: shop } = await supabase
      .from('shops')
      .select('id, slug')
      .eq('vendor_id', user.id)
      .maybeSingle();

    if (!shop) {
      setTickets([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('support_tickets')
      .select('*')
      .or(`vendor_id.eq.${shop.id},vendor_id.eq.${shop.slug}`)
      .order('created_at', { ascending: false });

    if (error) {
      setErrorMsg(error.message);
    } else {
      setTickets((data ?? []) as SupportTicket[]);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadVendorTickets();
  }, [loadVendorTickets]);

  const openThread = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    if (!supabase) return;
    const { data } = await supabase
      .from('support_ticket_messages')
      .select('*')
      .eq('ticket_id', ticket.id)
      .order('created_at', { ascending: true });
    setMessages((data ?? []) as SupportTicketMessage[]);
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !selectedTicket || !replyText.trim()) return;
    setErrorMsg(null);
    setBusy(true);
    const { error } = await supabase.rpc('reply_support_ticket', {
      p_ticket_id: selectedTicket.id,
      p_message: replyText.trim(),
    });
    setBusy(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setReplyText('');
    await openThread(selectedTicket);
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
        <h1 className="section-title" style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <LifeBuoy size={20} color="var(--lm-blue-700)" />
          <span>Shop Support Tickets</span>
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.88rem', marginTop: '0.2rem', marginBottom: '1.25rem' }}>
          View and reply to customer support tickets linked to your shop’s orders.
        </p>

        {errorMsg && (
          <div role="alert" style={{ backgroundColor: 'var(--lm-red-50)', border: '1px solid #fecaca', color: 'var(--lm-red-600)', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.9rem', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <AlertCircle size={17} /> <span>{errorMsg}</span>
          </div>
        )}

        {loading ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>Loading shop tickets...</p>
        ) : tickets.length === 0 ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>No support tickets linked to your shop.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {tickets.map((t) => (
              <div
                key={t.id}
                style={{
                  border: selectedTicket?.id === t.id ? '2px solid var(--lm-blue-600)' : '1px solid var(--lm-slate-200)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '0.95rem 1rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <strong>{t.ticket_number}</strong>
                    <span className="badge badge-blue">{t.category}</span>
                    <span className="badge badge-amber">{t.status.replace(/_/g, ' ')}</span>
                  </div>
                  <div style={{ fontWeight: 600, marginTop: '0.25rem' }}>{t.subject}</div>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => void openThread(t)}>
                  Open Thread
                </button>
              </div>
            ))}
          </div>
        )}

        {selectedTicket && (
          <div style={{ marginTop: '1.5rem', padding: '1.25rem', borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--lm-slate-50)', border: '1px solid var(--lm-slate-200)' }}>
            <h2 style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: '0.85rem' }}>
              {selectedTicket.ticket_number} — {selectedTicket.subject}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1rem' }}>
              {messages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: '0.7rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: m.sender_role === 'vendor' ? 'var(--lm-blue-50)' : 'var(--lm-white)',
                    border: '1px solid var(--lm-slate-200)',
                    fontSize: '0.86rem',
                  }}
                >
                  <strong style={{ textTransform: 'capitalize' }}>{m.sender_role}</strong>
                  <p style={{ marginTop: '0.2rem' }}>{m.message}</p>
                </div>
              ))}
            </div>
            {selectedTicket.status !== 'closed' && (
              <form onSubmit={handleReply} style={{ display: 'flex', gap: '0.6rem' }}>
                <input
                  type="text"
                  required
                  placeholder="Reply to customer..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  style={{ flex: 1, padding: '0.52rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--lm-slate-300)', fontSize: '0.88rem' }}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  <Send size={14} /> Send
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </VendorDashboardLayout>
  );
};
