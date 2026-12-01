import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase, SUPABASE_CONFIG_ERROR } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import {
  isValidEmail,
  isValidIndianMobile,
  normalizeIndianMobile,
  validatePassword,
} from '../../utils/validators';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';

export const RegisterPage: React.FC = () => {
  const { isConfigured } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!isValidIndianMobile(phone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    const pwdErr = validatePassword(password);
    if (pwdErr) {
      setErrorMsg(pwdErr);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('You must accept the Terms & Conditions to create an account.');
      return;
    }
    if (!supabase) {
      setErrorMsg(SUPABASE_CONFIG_ERROR);
      return;
    }

    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone: normalizeIndianMobile(phone),
        },
      },
    });
    setSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    if (data.session) {
      setSuccessMsg('Account created successfully! Redirecting to your account...');
    } else {
      setSuccessMsg(
        'Registration successful! Please check your email inbox to verify your account before signing in.'
      );
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.62rem 0.85rem',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--lm-slate-300)',
    fontSize: '0.94rem',
  };

  return (
    <div className="container section" style={{ maxWidth: '520px' }}>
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
          Create Customer Account
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.92rem', marginTop: '0.35rem', marginBottom: '1.5rem' }}>
          Shop from verified neighborhood businesses across India.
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
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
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
              padding: '0.85rem 0.95rem',
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1rem',
            }}
          >
            <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          <div>
            <label htmlFor="reg-name" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Aarav Sharma"
              style={inputStyle}
            />
          </div>

          <div>
            <label htmlFor="reg-email" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={inputStyle}
            />
          </div>

          <div>
            <label htmlFor="reg-phone" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Mobile Number (India)
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number (e.g., 9876543210)"
              style={inputStyle}
            />
          </div>

          <div>
            <label htmlFor="reg-password" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, include letter & number"
                style={{ ...inputStyle, paddingRight: '2.6rem' }}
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

          <div>
            <label htmlFor="reg-confirm" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Confirm Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="reg-confirm"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                style={{ ...inputStyle, paddingRight: '2.6rem' }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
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
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.84rem', color: 'var(--lm-slate-600)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              style={{ marginTop: 3 }}
            />
            <span>
              I agree to LOCAL MARKET’s Terms &amp; Conditions and Privacy Policy.
            </span>
          </label>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={submitting || !isConfigured}
            style={{ width: '100%', marginTop: '0.25rem' }}
          >
            <UserPlus size={18} />
            <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '0.88rem', color: 'var(--lm-slate-600)', marginTop: '1.35rem' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--lm-blue-700)', fontWeight: 700 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
