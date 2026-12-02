import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

/**
 * Guards admin-only routes.
 * Verifies both profile role === 'admin' and server-side public.is_admin() RPC.
 */
export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading: authLoading } = useAuth();
  const location = useLocation();
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user?.id || !supabase) {
      setIsAdmin(false);
      setCheckingAdmin(false);
      return;
    }

    if (profile?.role !== 'admin') {
      setIsAdmin(false);
      setCheckingAdmin(false);
      return;
    }

    let active = true;
    supabase.rpc('is_admin').then(({ data, error }) => {
      if (!active) return;
      setIsAdmin(Boolean(!error && data === true));
      setCheckingAdmin(false);
    });

    return () => {
      active = false;
    };
  }, [authLoading, user?.id, profile?.role]);

  if (authLoading || checkingAdmin) {
    return (
      <div className="container section" style={{ textAlign: 'center', paddingBlock: '4rem' }}>
        <p style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>
          Verifying administrator access...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!isAdmin) {
    return <Navigate to="/account" replace />;
  }

  return <>{children}</>;
};
