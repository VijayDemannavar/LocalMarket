import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { NotificationRecord } from '../../types/vendor';
import { AccountLayout } from './AccountLayout';

export const AccountNotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      setErrorMsg(error.message);
    } else {
      setNotifications((data ?? []) as NotificationRecord[]);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id: string) => {
    if (!supabase || !user?.id) return;
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('user_id', user.id);

    if (!error) {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    }
  };

  const markAllRead = async () => {
    if (!supabase) return;
    const { error } = await supabase.rpc('mark_all_notifications_read');
    if (!error) {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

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
              <Bell size={20} color="var(--lm-blue-700)" />
              <span>Notifications</span>
              {unreadCount > 0 && <span className="badge badge-blue">{unreadCount} unread</span>}
            </h1>
            <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
              Order updates, delivery milestones, refunds, and support replies.
            </p>
          </div>
          {unreadCount > 0 && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => void markAllRead()}>
              <CheckCheck size={15} /> Mark All Read
            </button>
          )}
        </div>

        {errorMsg && (
          <div role="alert" style={{ backgroundColor: 'var(--lm-red-50)', border: '1px solid #fecaca', color: 'var(--lm-red-600)', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.9rem', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <AlertCircle size={17} /> <span>{errorMsg}</span>
          </div>
        )}

        {loading ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <p style={{ color: 'var(--lm-slate-500)', paddingBlock: '1.5rem' }}>
            You have no notifications yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: '0.95rem 1.05rem',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--lm-slate-200)',
                  backgroundColor: n.is_read ? 'var(--lm-white)' : 'var(--lm-blue-50)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <strong>{n.title}</strong>
                    <span style={{ fontSize: '0.76rem', color: 'var(--lm-slate-400)' }}>
                      {new Date(n.created_at).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--lm-slate-600)', marginTop: '0.25rem' }}>
                    {n.message}
                  </p>
                  {n.link_url && (
                    <Link to={n.link_url} className="section-link" style={{ fontSize: '0.82rem', marginTop: '0.35rem' }}>
                      View Details
                    </Link>
                  )}
                </div>

                {!n.is_read && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => void markRead(n.id)}>
                    <Check size={14} /> Mark Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AccountLayout>
  );
};
