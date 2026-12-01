import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { supabase, SUPABASE_CONFIG_ERROR } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { isValidEmail } from '../../utils/validators';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';

export const ForgotPasswordPage: React.FC = () => {
  const { isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSent(false);

    if (!isValidEmail(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!supabase) {
      setErrorMsg(SUPABASE_CONFIG_ERROR);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSent(true);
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
        <Link to="/login" className="section-link" style={{ marginBottom: '1rem', fontSize: '0.85rem' }}>
          <ArrowLeft size={15} /> Back to Sign In
        </Link>
        <h1 className="section-title" style={{ fontSize: '1.55rem' }}>
          Forgot Password
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.92rem', marginTop: '0.35rem', marginBottom: '1.35rem' }}>
          Enter your registered email and we will send a secure password reset link.
        </p>

        {!isConfigured && <SupabaseNotice />}

        {errorMsg && (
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
            <AlertCircle size={17} />
            <span>{errorMsg}</span>
          </div>
        )}

        {sent && (
          <div
            role="status"
            style={{
              backgroundColor: 'var(--lm-emerald-50)',
              border: '1px solid #a7f3d0',
              color: 'var(--lm-emerald-600)',
              borderRadius: 'var(--radius-md)',
              padding: '0.8rem 0.9rem',
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1rem',
            }}
          >
            <CheckCircle2 size={17} />
            <span>Password reset link sent! Check your email inbox.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label htmlFor="forgot-email" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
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

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={submitting || !isConfigured}
            style={{ width: '100%' }}
          >
            <Mail size={18} />
            <span>{submitting ? 'Sending link...' : 'Send Reset Link'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
