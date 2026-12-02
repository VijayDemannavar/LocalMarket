import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

/**
 * Guards vendor-only onboarding & subscription routes.
 * Verifies both server-stored profile role AND an approved shop row in public.shops.
 */
export const ApprovedVendorRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading: authLoading } = useAuth();
  const location = useLocation();
  const [checkingShop, setCheckingShop] = useState(true);
  const [isApproved, setIsApproved] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user?.id || !supabase) {
      setIsApproved(false);
      setCheckingShop(false);
      return;
    }

    let active = true;
    supabase
      .from('shops')
      .select('id, approval_status')
      .eq('vendor_id', user.id)
      .eq('approval_status', 'approved')
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        const roleOk = profile?.role === 'vendor' || profile?.role === 'admin';
        setIsApproved(Boolean(!error && data && roleOk));
        setCheckingShop(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, user?.id, profile?.role]);

  if (authLoading || checkingShop) {
    return (
      <div className="container section" style={{ textAlign: 'center', paddingBlock: '4rem' }}>
        <p style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>
          Verifying vendor access...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!isApproved) {
    return <Navigate to="/vendor/application-status" replace />;
  }

  return <>{children}</>;
};
