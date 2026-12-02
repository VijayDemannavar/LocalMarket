import React, { useCallback, useEffect, useState } from 'react';
import { AdminDashboardLayout } from './AdminDashboardLayout';
import { supabase } from '../../lib/supabase';

interface SupportTicketRow {
  id: string;
  ticket_number: string;
  customer_id: string;
  order_id: string | null;
  vendor_id: string | null;
  category: string;
  subject: string;
  description: string | null;
  status: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

const TICKET_STATUSES = ['open', 'in_progress', 'waiting_for_customer', 'resolved', 'closed'] as const;

export const AdminSupportPage: React.FC = () => {
  const [tickets, setTickets] = useState<SupportTicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadTickets = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('support_tickets')
      .select('id, ticket_number, customer_id, order_id, vendor_id, category, subject, description, status, assigned_to, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setTickets((data as SupportTicketRow[]) || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleStatusUpdate = async (ticketId: string, newStatus: string) => {
    if (!supabase) return;
    setUpdatingId(ticketId);
    setMessage(null);

    const { error } = await supabase.rpc('admin_update_support_ticket', {
      p_ticket_id: ticketId,
      p_status: newStatus,
      p_assigned_to: null,
    });

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({ type: 'success', text: `Ticket updated to ${newStatus.replace(/_/g, ' ')}.` });
      await loadTickets();
    }
    setUpdatingId(null);
  };

  return (
    <AdminDashboardLayout>
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
        <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.2rem', color: 'var(--lm-blue-900)' }}>
          Customer Support Tickets
        </h2>
        <p style={{ margin: 0, color: 'var(--lm-slate-500)', fontSize: '0.9rem' }}>
          Review and update customer support ticket statuses.
        </p>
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
          Loading support tickets...
        </div>
      ) : tickets.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--lm-slate-500)' }}>
          No support tickets found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {tickets.map((ticket) => (
            <div key={ticket.id} className="card" style={{ padding: '1rem 1.1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ maxWidth: '720px' }}>
                <h3 style={{ margin: '0 0 0.2rem', fontSize: '1rem', color: 'var(--lm-blue-900)' }}>
                  #{ticket.ticket_number} · {ticket.subject}
                </h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--lm-slate-500)' }}>
                  Category: {ticket.category} · Customer: {ticket.customer_id.slice(0, 8)}…
                  {ticket.order_id ? ` · Order: ${ticket.order_id.slice(0, 8)}…` : ''}
                  {ticket.assigned_to ? ` · Assigned: ${ticket.assigned_to.slice(0, 8)}…` : ''} ·{' '}
                  {new Date(ticket.created_at).toLocaleDateString('en-IN')}
                </p>
                {ticket.description && (
                  <p style={{ margin: '0.35rem 0 0', fontSize: '0.86rem', color: 'var(--lm-slate-600)' }}>
                    {ticket.description}
                  </p>
                )}
              </div>
              <select
                aria-label={`Status for ticket ${ticket.subject}`}
                className="input"
                value={ticket.status}
                disabled={updatingId === ticket.id}
                onChange={(e) => handleStatusUpdate(ticket.id, e.target.value)}
                style={{ minWidth: '175px' }}
              >
                {TICKET_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}
    </AdminDashboardLayout>
  );
};
