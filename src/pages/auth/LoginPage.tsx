import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, AlertCircle } from 'lucide-react';
import { supabase, SUPABASE_CONFIG_ERROR } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { isValidEmail } from '../../utils/validators';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';

interface LocationState {
  from?: { pathname: string; search?: string };
}

export const LoginPage: React.FC = () => {
  const { isConfigured, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;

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
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    const redirectTo = state?.from
      ? `${state.from.pathname}${state.from.search ?? ''}`
      : '/account';
    navigate(redirectTo, { replace: true });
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
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.92rem', marginTop: '0.35rem', marginBottom: '1.5rem' }}>
          Access your profile, saved addresses, and wishlist.
        </p>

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
