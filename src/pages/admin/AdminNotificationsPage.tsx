import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { AdminDashboardLayout } from './AdminDashboardLayout';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export const AdminNotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!supabase || !user?.id) return;
    setLoading(true);
    const { data } = await supabase
      .from('notifications')
      .select('id, title, message, type, is_read, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    setNotifications((data as NotificationRow[]) || []);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkAllRead = async () => {
    if (!supabase) return;
    setMarkingAll(true);
    await supabase.rpc('mark_all_notifications_read');
    await loadNotifications();
    setMarkingAll(false);
  };

  return (
    <AdminDashboardLayout>
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
        <div>
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.2rem', color: 'var(--lm-blue-900)' }}>
            Admin Notifications
          </h2>
          <p style={{ margin: 0, color: 'var(--lm-slate-500)', fontSize: '0.9rem' }}>
            System alerts and marketplace updates for your administrator account.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={markingAll || notifications.every((n) => n.is_read)}
          onClick={handleMarkAllRead}
        >
          <CheckCheck size={15} />
          Mark all read
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--lm-slate-500)' }}>
          Loading notifications...
        </div>
      ) : notifications.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--lm-slate-500)' }}>
          <Bell size={24} style={{ marginBottom: '0.5rem', opacity: 0.6 }} />
          <p style={{ margin: 0 }}>No notifications yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {notifications.map((n) => (
            <div
              key={n.id}
              className="card"
              style={{
                padding: '1rem 1.1rem',
                borderLeft: n.is_read ? undefined : '4px solid var(--lm-blue-700)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <strong style={{ color: 'var(--lm-blue-900)' }}>{n.title}</strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--lm-slate-400)' }}>
                  {new Date(n.created_at).toLocaleString('en-IN')}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--lm-slate-600)' }}>{n.message}</p>
            </div>
          ))}
        </div>
      )}
    </AdminDashboardLayout>
  );
};
