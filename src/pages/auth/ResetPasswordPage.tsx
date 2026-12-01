import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { supabase, SUPABASE_CONFIG_ERROR } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { validatePassword } from '../../utils/validators';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';

export const ResetPasswordPage: React.FC = () => {
  const { isConfigured } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const pwdErr = validatePassword(password);
    if (pwdErr) {
      setErrorMsg(pwdErr);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!supabase) {
      setErrorMsg(SUPABASE_CONFIG_ERROR);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setSuccessMsg('Password updated successfully! Redirecting to your account...');
    window.setTimeout(() => navigate('/account', { replace: true }), 1500);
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
        <h1 className="section-title" style={{ fontSize: '1.55rem' }}>
          Set New Password
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.92rem', marginTop: '0.35rem', marginBottom: '1.35rem' }}>
          Choose a strong password for your LOCAL MARKET account.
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

        {successMsg && (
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
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label htmlFor="reset-pwd" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              New Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="reset-pwd"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, letter & number"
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
                aria-label="Toggle password visibility"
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

          <div>
            <label htmlFor="reset-confirm" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Confirm New Password
            </label>
            <input
              id="reset-confirm"
              type={showPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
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
            <KeyRound size={18} />
            <span>{submitting ? 'Updating...' : 'Update Password'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
