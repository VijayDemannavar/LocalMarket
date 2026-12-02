import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';
import { NotificationRecord } from '../../../types/vendor';
import { VendorDashboardLayout } from './VendorDashboardLayout';

export const VendorNotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30);
    setNotifications((data ?? []) as NotificationRecord[]);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id: string) => {
    if (!supabase || !user?.id) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('user_id', user.id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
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
          <Bell size={20} color="var(--lm-blue-700)" />
          <span>Notifications</span>
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.88rem', marginTop: '0.2rem', marginBottom: '1.25rem' }}>
          Updates on product approvals, orders, and optional subscription status.
        </p>

        {loading ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>No notifications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: '0.9rem 1rem',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--lm-slate-200)',
                  backgroundColor: n.is_read ? 'var(--lm-white)' : 'var(--lm-blue-50)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                }}
              >
                <div>
                  <strong style={{ fontSize: '0.94rem' }}>{n.title}</strong>
                  <p style={{ fontSize: '0.86rem', color: 'var(--lm-slate-600)', marginTop: '0.2rem' }}>{n.message}</p>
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
    </VendorDashboardLayout>
  );
};
