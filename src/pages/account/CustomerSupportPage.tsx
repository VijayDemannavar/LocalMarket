import React, { useCallback, useEffect, useState } from 'react';
import { LifeBuoy, Plus, Send, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { OrderRecord } from '../../types/orders';
import { SupportCategory, SupportTicket, SupportTicketMessage } from '../../types/support';
import { AccountLayout } from './AccountLayout';

export const CustomerSupportPage: React.FC = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<SupportTicketMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState<SupportCategory>('order');
  const [orderId, setOrderId] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [replyText, setReplyText] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [tRes, oRes] = await Promise.all([
      supabase
        .from('support_tickets')
        .select('*')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('orders')
        .select('id, order_number, vendor_name')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    if (tRes.error) {
      setErrorMsg(tRes.error.message);
    } else {
      setTickets((tRes.data ?? []) as SupportTicket[]);
    }
    setOrders((oRes.data ?? []) as OrderRecord[]);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const openTicketThread = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    if (!supabase) return;
    const { data } = await supabase
      .from('support_ticket_messages')
      .select('*')
      .eq('ticket_id', ticket.id)
      .order('created_at', { ascending: true });
    setMessages((data ?? []) as SupportTicketMessage[]);
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);

    const { error } = await supabase.rpc('create_support_ticket', {
      p_category: category,
      p_subject: subject.trim(),
      p_description: description.trim(),
      p_order_id: orderId || null,
    });
    setBusy(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setShowForm(false);
    setSubject('');
    setDescription('');
    setOrderId('');
    setSuccessMsg('Support ticket created.');
    await loadTickets();
  };

  const handleSendReply = async (e: React.FormEvent) => {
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
    await openTicketThread(selectedTicket);
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.58rem 0.8rem',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--lm-slate-300)',
    fontSize: '0.9rem',
    backgroundColor: 'var(--lm-white)',
  };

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
            <h1 className="section-title" style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <LifeBuoy size={20} color="var(--lm-blue-700)" />
              <span>Customer Support</span>
            </h1>
            <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
              Create support tickets, link orders, and view replies.
            </p>
          </div>
          {!showForm && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>
              <Plus size={15} /> New Support Ticket
            </button>
          )}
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

        {showForm && (
          <form onSubmit={handleCreateTicket} style={{ backgroundColor: 'var(--lm-slate-50)', border: '1px solid var(--lm-slate-200)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Open a Support Ticket</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value as SupportCategory)} style={inputStyle}>
                  <option value="order">Order</option>
                  <option value="payment">Payment</option>
                  <option value="delivery">Delivery</option>
                  <option value="refund">Refund</option>
                  <option value="account">Account</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Link Order (Optional)</label>
                <select value={orderId} onChange={(e) => setOrderId(e.target.value)} style={inputStyle}>
                  <option value="">None</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.order_number} — {o.vendor_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Subject *</label>
              <input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Brief summary of your issue" style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Detailed Description *</label>
              <textarea rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Provide details so our team or vendor can help quickly..." style={{ ...inputStyle, fontFamily: 'inherit', resize: 'vertical' }} />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                {busy ? 'Submitting...' : 'Submit Ticket'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>Loading support tickets...</p>
        ) : tickets.length === 0 ? (
          <p style={{ color: 'var(--lm-slate-500)', paddingBlock: '1.5rem' }}>No support tickets submitted yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {tickets.map((t) => (
              <div
                key={t.id}
                style={{
                  border: selectedTicket?.id === t.id ? '2px solid var(--lm-blue-600)' : '1px solid var(--lm-slate-200)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong>{t.ticket_number}</strong>
                    <span className="badge badge-blue">{t.category}</span>
                    <span className="badge badge-amber">{t.status.replace(/_/g, ' ')}</span>
                  </div>
                  <div style={{ fontWeight: 600, marginTop: '0.25rem' }}>{t.subject}</div>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => void openTicketThread(t)}>
                  View Conversation
                </button>
              </div>
            ))}
          </div>
        )}

        {selectedTicket && (
          <div style={{ marginTop: '1.5rem', padding: '1.25rem', borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--lm-slate-50)', border: '1px solid var(--lm-slate-200)' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.85rem' }}>
              Conversation: {selectedTicket.ticket_number} — {selectedTicket.subject}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1rem' }}>
              {messages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: '0.75rem 0.9rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: m.sender_role === 'customer' ? 'var(--lm-white)' : 'var(--lm-blue-50)',
                    border: '1px solid var(--lm-slate-200)',
                    fontSize: '0.88rem',
                  }}
                >
                  <strong style={{ textTransform: 'capitalize' }}>{m.sender_role}</strong>{' '}
                  <span style={{ fontSize: '0.75rem', color: 'var(--lm-slate-400)' }}>
                    • {new Date(m.created_at).toLocaleString('en-IN')}
                  </span>
                  <p style={{ marginTop: '0.25rem' }}>{m.message}</p>
                </div>
              ))}
            </div>
            {selectedTicket.status !== 'closed' && (
              <form onSubmit={handleSendReply} style={{ display: 'flex', gap: '0.6rem' }}>
                <input
                  type="text"
                  required
                  placeholder="Write a reply..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  style={{ ...inputStyle, flex: 1 }}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  <Send size={14} /> Reply
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </AccountLayout>
  );
};
