import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { User, MapPin, Heart, Package, LayoutDashboard, LogOut, Store, Bell, LifeBuoy } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const AccountLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const navItems = [
    { to: '/account', label: 'My Account', icon: LayoutDashboard, end: true },
    { to: '/account/profile', label: 'My Profile', icon: User, end: false },
    { to: '/account/addresses', label: 'My Addresses', icon: MapPin, end: false },
    { to: '/account/wishlist', label: 'My Wishlist', icon: Heart, end: false },
    { to: '/account/orders', label: 'My Orders', icon: Package, end: false },
    { to: '/account/notifications', label: 'Notifications', icon: Bell, end: false },
    { to: '/account/support', label: 'Customer Support', icon: LifeBuoy, end: false },
    {
      to:
        profile?.role === 'admin'
          ? '/admin'
          : profile?.role === 'vendor'
            ? '/vendor/dashboard'
            : '/vendor/application-status',
      label:
        profile?.role === 'admin'
          ? 'Admin Dashboard'
          : profile?.role === 'vendor'
            ? 'Vendor Dashboard'
            : 'Vendor Application',
      icon: Store,
      end: false,
    },
  ];

  return (
    <div className="container section">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.75rem',
          alignItems: 'start',
        }}
      >
        {/* Sidebar */}
        <aside
          style={{
            backgroundColor: 'var(--lm-white)',
            border: '1px solid var(--lm-slate-200)',
            borderRadius: 'var(--radius-xl)',
            padding: '1.25rem',
            maxWidth: '300px',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.85rem',
              paddingBottom: '1rem',
              borderBottom: '1px solid var(--lm-slate-100)',
              marginBottom: '0.85rem',
            }}
          >
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.full_name}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 'var(--radius-full)',
                  objectFit: 'cover',
                }}
              />
            ) : (
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--lm-blue-100)',
                  color: 'var(--lm-blue-700)',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 800,
                  fontSize: '1.1rem',
                }}
              >
                {(profile?.full_name ?? user?.email ?? 'C')[0]?.toUpperCase()}
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: '0.98rem', truncate: 'true' } as React.CSSProperties}>
                {profile?.full_name ?? 'Customer'}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--lm-slate-500)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {profile?.email ?? user?.email}
              </div>
            </div>
          </div>

          <nav aria-label="Customer Account Navigation" style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  style={{ width: '100%' }}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="nav-link"
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: 'var(--lm-red-600)',
                marginTop: '0.35rem',
              }}
            >
              <LogOut size={17} />
              <span>Sign Out</span>
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <div style={{ gridColumn: 'span 2 / span 2', minWidth: 0 }}>{children}</div>
      </div>
    </div>
  );
};
