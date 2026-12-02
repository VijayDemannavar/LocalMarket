import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2, Store, Users, ShoppingBag, LifeBuoy, IndianRupee, Bell } from 'lucide-react';
import { AdminDashboardLayout } from './AdminDashboardLayout';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { formatInr } from '../../utils/formatters';
import { ThemeSettingsCard } from '../../components/common/ThemeSettingsCard';

interface OverviewStats {
  totalRevenue: number;
  totalOrders: number;
  pendingApplications: number;
  approvedShops: number;
  totalCustomers: number;
  openTickets: number;
  unreadNotifications: number;
}

export const AdminOverviewPage: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<OverviewStats>({
    totalRevenue: 0,
    totalOrders: 0,
    pendingApplications: 0,
    approvedShops: 0,
    totalCustomers: 0,
    openTickets: 0,
    unreadNotifications: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const client = supabase;
    if (!client || !user?.id) return;
    let active = true;

    const loadStats = async () => {
      setLoading(true);
      setError(null);
      try {
        const [
          ordersRes,
          appsRes,
          shopsRes,
          customersRes,
          ticketsRes,
          notifRes,
        ] = await Promise.all([
          client.from('orders').select('total_inr, payment_status'),
          client.from('vendor_applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
          client.from('shops').select('id', { count: 'exact', head: true }).eq('approval_status', 'approved'),
          client.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
          client.from('support_tickets').select('id', { count: 'exact', head: true }).in('status', ['open', 'in_progress']),
          client
            .from('notifications')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('is_read', false),
        ]);

        if (!active) return;

        const orders = ordersRes.data || [];
        const totalRevenue = orders
          .filter((o) => o.payment_status === 'paid')
          .reduce((sum, o) => sum + Number(o.total_inr || 0), 0);

        setStats({
          totalRevenue,
          totalOrders: orders.length,
          pendingApplications: appsRes.count ?? 0,
          approvedShops: shopsRes.count ?? 0,
          totalCustomers: customersRes.count ?? 0,
          openTickets: ticketsRes.count ?? 0,
          unreadNotifications: notifRes.count ?? 0,
        });
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load admin overview.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadStats();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const cards = [
    {
      label: 'Marketplace Revenue (Paid)',
      value: formatInr(stats.totalRevenue),
      icon: IndianRupee,
      to: '/admin/orders',
    },
    {
      label: 'Total Orders',
      value: String(stats.totalOrders),
      icon: ShoppingBag,
      to: '/admin/orders',
    },
    {
      label: 'Pending Vendor Applications',
      value: String(stats.pendingApplications),
      icon: FileCheck2,
      to: '/admin/applications',
    },
    {
      label: 'Approved Shops',
      value: String(stats.approvedShops),
      icon: Store,
      to: '/admin/vendors',
    },
    {
      label: 'Registered Customers',
      value: String(stats.totalCustomers),
      icon: Users,
      to: '/admin/customers',
    },
    {
      label: 'Open Support Tickets',
      value: String(stats.openTickets),
      icon: LifeBuoy,
      to: '/admin/support',
    },
    {
      label: 'Unread Notifications',
      value: String(stats.unreadNotifications),
      icon: Bell,
      to: '/admin/notifications',
    },
  ];

  return (
    <AdminDashboardLayout>
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
        <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.2rem', color: 'var(--lm-blue-900)' }}>
          Marketplace Overview
        </h2>
        <p style={{ margin: 0, color: 'var(--lm-slate-500)', fontSize: '0.9rem' }}>
          Monitor marketplace activity, pending vendor reviews, orders, and customer support.
        </p>
      </div>

      {error && (
        <div className="card" style={{ padding: '1rem', marginBottom: '1rem', borderColor: '#fecaca', background: '#fef2f2', color: '#991b1b' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--lm-slate-500)' }}>
          Loading marketplace metrics...
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '1rem',
          }}
        >
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                to={card.to}
                className="card"
                style={{
                  padding: '1.1rem',
                  textDecoration: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.84rem', color: 'var(--lm-slate-500)', fontWeight: 600 }}>
                    {card.label}
                  </span>
                  <Icon size={18} color="var(--lm-blue-700)" />
                </div>
                <strong style={{ fontSize: '1.5rem', color: 'var(--lm-blue-900)' }}>
                  {card.value}
                </strong>
              </Link>
            );
          })}
        </div>
      )}
      <ThemeSettingsCard />
    </AdminDashboardLayout>
  );
};
