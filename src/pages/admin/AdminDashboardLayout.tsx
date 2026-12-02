import React, { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  FileCheck2,
  Store,
  Package,
  Users,
  ShoppingBag,
  LifeBuoy,
  Bell,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const AdminDashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 899px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 899px)');
    const handleChange = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches);
      if (!e.matches) setMobileNavOpen(false);
    };
    setIsMobile(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (!isMobile || !mobileNavOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobile, mobileNavOpen]);

  const navItems = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/applications', label: 'Vendor Applications', icon: FileCheck2, end: false },
    { to: '/admin/vendors', label: 'Vendors & Shops', icon: Store, end: false },
    { to: '/admin/products', label: 'Products', icon: Package, end: false },
    { to: '/admin/customers', label: 'Customers', icon: Users, end: false },
    { to: '/admin/orders', label: 'Orders & Deliveries', icon: ShoppingBag, end: false },
    { to: '/admin/support', label: 'Support Tickets', icon: LifeBuoy, end: false },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell, end: false },
  ];

  const sidebarContent = (
    <>
      {isMobile && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: '0.75rem',
            marginBottom: '0.75rem',
            borderBottom: '1px solid var(--lm-slate-200)',
          }}
        >
          <strong style={{ fontSize: '0.95rem', color: 'var(--lm-blue-900)' }}>Admin Menu</strong>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close admin menu"
          >
            <X size={18} />
          </button>
        </div>
      )}

      <nav aria-label="Admin Dashboard Navigation" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => {
                if (isMobile) setMobileNavOpen(false);
              }}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                padding: '0.65rem 0.85rem',
                borderRadius: 'var(--lm-radius-md)',
                fontWeight: isActive ? 700 : 500,
                fontSize: '0.92rem',
                textDecoration: 'none',
                background: isActive ? 'var(--lm-blue-50)' : 'transparent',
                color: isActive ? 'var(--lm-blue-700)' : 'var(--lm-slate-700)',
              })}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );

  return (
    <div className="container section">
      <div
        className="card"
        style={{
          padding: '1rem 1.25rem',
          marginBottom: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {isMobile && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
            >
              <Menu size={18} />
            </button>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={22} color="var(--lm-blue-700)" />
            <div>
              <h1 style={{ fontSize: '1.15rem', margin: 0, color: 'var(--lm-blue-900)' }}>
                Admin Control Center
              </h1>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--lm-slate-500)' }}>
                Signed in as {profile?.full_name || profile?.email || 'Administrator'}
              </p>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to="/" className="btn btn-outline btn-sm">
            View Marketplace
          </Link>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '250px minmax(0, 1fr)',
          gap: '1.25rem',
          alignItems: 'start',
        }}
      >
        {!isMobile && (
          <aside className="card" style={{ padding: '0.85rem', position: 'sticky', top: '5.5rem' }}>
            {sidebarContent}
          </aside>
        )}

        {isMobile && mobileNavOpen && (
          <div
            role="dialog"
            aria-modal="true"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 60,
              background: 'rgba(15, 23, 42, 0.45)',
              display: 'flex',
            }}
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              className="card"
              style={{
                width: '270px',
                maxWidth: '85vw',
                height: '100%',
                borderRadius: 0,
                padding: '1rem',
                overflowY: 'auto',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {sidebarContent}
            </div>
          </div>
        )}

        <main style={{ minWidth: 0 }}>{children}</main>
      </div>
    </div>
  );
};
