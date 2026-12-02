import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, AlertCircle, User, Store, ShieldCheck } from 'lucide-react';
import { supabase, SUPABASE_CONFIG_ERROR } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { isValidEmail } from '../../utils/validators';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';

interface LocationState {
  from?: { pathname: string; search?: string };
}

type LoginAccountType = 'customer' | 'vendor' | 'admin';

export const LoginPage: React.FC = () => {
  const { isConfigured, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;

  const [accountType, setAccountType] = useState<LoginAccountType>('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearSessionNotice();
    setErrorMsg(null);

    if (!isValidEmail(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }
    if (!supabase) {
      setErrorMsg(SUPABASE_CONFIG_ERROR);
      return;
    }

    setSubmitting(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      setSubmitting(false);
      setErrorMsg(error?.message || 'Unable to sign in.');
      return;
    }

    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    if (profileError || !profileData) {
      await supabase.auth.signOut();
      setSubmitting(false);
      setErrorMsg('Unable to verify account role. Please try again.');
      return;
    }

    const actualRole = profileData.role as LoginAccountType;

    if (accountType === 'customer') {
      if (actualRole !== 'customer') {
        await supabase.auth.signOut();
        setSubmitting(false);
        setErrorMsg(`This account is registered as "${actualRole}", not a Customer account.`);
        return;
      }
      setSubmitting(false);
      const redirectTo = state?.from ? `${state.from.pathname}${state.from.search ?? ''}` : '/account';
      navigate(redirectTo, { replace: true });
      return;
    }

    if (accountType === 'vendor') {
      if (actualRole !== 'vendor') {
        await supabase.auth.signOut();
        setSubmitting(false);
        setErrorMsg(
          actualRole === 'customer'
            ? 'This account is not an approved vendor yet. Please sign in as Customer to check your application status.'
            : `This account is registered as "${actualRole}", not a Vendor account.`
        );
        return;
      }

      const { data: approvedShop } = await supabase
        .from('shops')
        .select('id')
        .eq('vendor_id', data.user.id)
        .eq('approval_status', 'approved')
        .maybeSingle();

      if (!approvedShop) {
        await supabase.auth.signOut();
        setSubmitting(false);
        setErrorMsg('Your vendor shop is not approved yet.');
        return;
      }

      setSubmitting(false);
      navigate('/vendor/dashboard', { replace: true });
      return;
    }

    // accountType === 'admin'
    const { data: isAdminRpc, error: adminRpcError } = await supabase.rpc('is_admin');
    if (actualRole !== 'admin' || adminRpcError || isAdminRpc !== true) {
      await supabase.auth.signOut();
      setSubmitting(false);
      setErrorMsg('Unauthorized: This account does not have Administrator privileges.');
      return;
    }

    setSubmitting(false);
    navigate('/admin', { replace: true });
  };

  return (
    <div className="container section" style={{ maxWidth: '480px' }}>
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <h1 className="section-title" style={{ fontSize: '1.65rem' }}>
          Sign In to LOCAL MARKET
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.92rem', marginTop: '0.35rem', marginBottom: '1.15rem' }}>
          Select your account type and sign in.
        </p>

        <div
          role="tablist"
          aria-label="Account type"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '0.5rem',
            marginBottom: '1.25rem',
          }}
        >
          {(
            [
              { id: 'customer', label: 'Customer', icon: User },
              { id: 'vendor', label: 'Vendor', icon: Store },
              { id: 'admin', label: 'Admin', icon: ShieldCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = accountType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setAccountType(tab.id);
                  setErrorMsg(null);
                }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.3rem',
                  padding: '0.65rem 0.5rem',
                  borderRadius: 'var(--radius-md)',
                  border: active ? '2px solid var(--lm-blue-700)' : '1px solid var(--lm-slate-200)',
                  background: active ? 'var(--lm-blue-50)' : 'var(--lm-white)',
                  color: active ? 'var(--lm-blue-800)' : 'var(--lm-slate-600)',
                  fontWeight: active ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                <Icon size={17} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {!isConfigured && <SupabaseNotice />}

        {(errorMsg || sessionNotice) && (
          <div
            role="alert"
            style={{
              backgroundColor: 'var(--lm-red-50)',
              border: '1px solid #fecaca',
              color: 'var(--lm-red-600)',
              borderRadius: 'var(--radius-md)',
              padding: '0.75rem 0.9rem',
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1rem',
            }}
          >
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
            <span>{errorMsg ?? sessionNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label htmlFor="login-email" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--lm-slate-300)',
                fontSize: '0.94rem',
              }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <label htmlFor="login-password" style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                Password
              </label>
              <Link to="/forgot-password" style={{ fontSize: '0.82rem', color: 'var(--lm-blue-700)', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                style={{
                  width: '100%',
                  padding: '0.65rem 2.6rem 0.65rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--lm-slate-300)',
                  fontSize: '0.94rem',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--lm-slate-500)',
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={submitting || !isConfigured}
            style={{ width: '100%', marginTop: '0.35rem' }}
          >
            <LogIn size={18} />
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '0.88rem', color: 'var(--lm-slate-600)', marginTop: '1.35rem' }}>
          New to LOCAL MARKET?{' '}
          <Link to="/register" style={{ color: 'var(--lm-blue-700)', fontWeight: 700 }}>
            Create a customer account
          </Link>
        </p>
      </div>
    </div>
  );
};
