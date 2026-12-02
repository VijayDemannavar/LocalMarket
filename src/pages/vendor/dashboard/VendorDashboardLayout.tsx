import React, { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  Package,
  ShoppingBag,
  BarChart3,
  Sparkles,
  Bell,
  Star,
  Settings,
  LifeBuoy,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

export const VendorDashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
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
    { to: '/vendor/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/vendor/onboarding', label: 'Shop Profile', icon: Store, end: false },
    { to: '/vendor/products', label: 'Products', icon: Package, end: false },
    { to: '/vendor/orders', label: 'Orders', icon: ShoppingBag, end: false },
    { to: '/vendor/analytics', label: 'Sales Analytics', icon: BarChart3, end: false },
    { to: '/vendor/subscription', label: 'Subscription', icon: Sparkles, end: false },
    { to: '/vendor/notifications', label: 'Notifications', icon: Bell, end: false },
    { to: '/vendor/reviews', label: 'Reviews & Ratings', icon: Star, end: false },
    { to: '/vendor/support', label: 'Customer Support', icon: LifeBuoy, end: false },
    { to: '/vendor/settings', label: 'Account Settings', icon: Settings, end: false },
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
          <strong style={{ fontSize: '0.95rem', color: 'var(--lm-blue-900)' }}>Vendor Menu</strong>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close vendor menu"
          >
            <X size={18} />
          </button>
        </div>
      )}

      <nav aria-label="Vendor Dashboard Navigation" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileNavOpen(false)}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px solid var(--lm-slate-100)' }}>
        <Link
          to="/account"
          className="btn btn-ghost btn-sm"
          style={{ width: '100%', justifyContent: 'flex-start' }}
          onClick={() => setMobileNavOpen(false)}
        >
          Switch to Customer Account
        </Link>
      </div>
    </>
  );

  return (
    <div className="container section">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1rem',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span className="badge badge-emerald">Approved Vendor Portal</span>
          <span style={{ marginLeft: '0.6rem', fontSize: '0.88rem', color: 'var(--lm-slate-500)' }}>
            Signed in as <strong>{profile?.full_name ?? 'Vendor'}</strong>
          </span>
        </div>
        {isMobile && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label={mobileNavOpen ? 'Close vendor menu' : 'Open vendor menu'}
            aria-expanded={mobileNavOpen}
            aria-controls="vendor-mobile-sidebar"
          >
            {mobileNavOpen ? <X size={16} /> : <Menu size={16} />}
            <span>Menu</span>
          </button>
        )}
      </div>

      {/* Mobile Backdrop & Slide-over Sidebar */}
      {isMobile && mobileNavOpen && (
        <div
          role="presentation"
          onClick={() => setMobileNavOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 55,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            justifyContent: 'flex-start',
          }}
        >
          <aside
            id="vendor-mobile-sidebar"
            role="dialog"
            aria-modal="true"
            aria-label="Vendor Dashboard Menu"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--lm-white)',
              width: '280px',
              maxWidth: '85vw',
              height: '100%',
              padding: '1.15rem',
              overflowY: 'auto',
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : '260px minmax(0, 1fr)',
          gap: '1.5rem',
          alignItems: 'start',
        }}
      >
        {!isMobile && (
          <aside
            aria-label="Vendor Dashboard Sidebar"
            style={{
              backgroundColor: 'var(--lm-white)',
              border: '1px solid var(--lm-slate-200)',
              borderRadius: 'var(--radius-xl)',
              padding: '1.1rem',
              width: '100%',
            }}
          >
            {sidebarContent}
          </aside>
        )}

        <div style={{ minWidth: 0 }}>{children}</div>
      </div>
    </div>
  );
};
