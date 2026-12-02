import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface LocationState {
  from?: { pathname: string; search?: string };
}

export const GuestOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  const state = location.state as LocationState | null;

  if (loading) {
    return (
      <div className="container section" style={{ textAlign: 'center', paddingBlock: '4rem' }}>
        <p style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>Loading...</p>
      </div>
    );
  }

  if (user) {
    const defaultTarget =
      profile?.role === 'admin'
        ? '/admin'
        : profile?.role === 'vendor'
          ? '/vendor/dashboard'
          : '/account';
    const target = state?.from
      ? `${state.from.pathname}${state.from.search ?? ''}`
      : defaultTarget;
    return <Navigate to={target} replace />;
  }

  return <>{children}</>;
};
