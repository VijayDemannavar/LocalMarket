import React, { useEffect, useState } from 'react';
import { Save, Upload, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { isValidIndianMobile, normalizeIndianMobile } from '../../utils/validators';
import { AccountLayout } from './AccountLayout';
import { ThemeSettingsCard } from '../../components/common/ThemeSettingsCard';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export const AccountProfilePage: React.FC = () => {
  const { profile, user, refreshProfile } = useAuth();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone ?? '');
    }
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg('Full name must be at least 2 characters.');
      return;
    }
    if (phone.trim() && !isValidIndianMobile(phone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    if (!supabase || !user?.id) return;

    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        phone: phone.trim() ? normalizeIndianMobile(phone) : null,
      })
      .eq('id', user.id);
    setSaving(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    await refreshProfile();
    setSuccessMsg('Profile updated successfully.');
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !supabase || !user?.id) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrorMsg('Only JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setErrorMsg('Profile image must be 2 MB or smaller.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;

    setUploading(true);
    const { error: uploadErr } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true, contentType: file.type });

    if (uploadErr) {
      setUploading(false);
      setErrorMsg(uploadErr.message);
      return;
    }

    const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(path);

    const { error: updateErr } = await supabase
      .from('profiles')
      .update({ avatar_url: publicUrlData.publicUrl })
      .eq('id', user.id);

    setUploading(false);
    if (updateErr) {
      setErrorMsg(updateErr.message);
      return;
    }

    await refreshProfile();
    setSuccessMsg('Profile photo updated.');
  };

  const createdDate = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '—';

  return (
    <AccountLayout>
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '1.75rem',
        }}
      >
        <h1 className="section-title" style={{ fontSize: '1.5rem' }}>
          My Profile
        </h1>
        <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.9rem', marginTop: '0.25rem', marginBottom: '1.5rem' }}>
          Member since <strong>{createdDate}</strong>
        </p>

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
              padding: '0.75rem 0.9rem',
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

        {/* Avatar Upload */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '1rem',
            paddingBottom: '1.25rem',
            marginBottom: '1.25rem',
            borderBottom: '1px solid var(--lm-slate-100)',
          }}
        >
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.full_name}
              style={{ width: 72, height: 72, borderRadius: 'var(--radius-full)', objectFit: 'cover' }}
            />
          ) : (
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--lm-blue-100)',
                color: 'var(--lm-blue-700)',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: '1.4rem',
              }}
            >
              {(profile?.full_name ?? user?.email ?? 'C')[0]?.toUpperCase()}
            </div>
          )}
          <div>
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={15} />
              <span>{uploading ? 'Uploading...' : 'Upload Profile Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                disabled={uploading}
                style={{ display: 'none' }}
              />
            </label>
            <p style={{ fontSize: '0.78rem', color: 'var(--lm-slate-500)', marginTop: '0.35rem' }}>
              JPEG, PNG, or WebP up to 2 MB.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '480px' }}>
          <div>
            <label htmlFor="prof-name" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              style={{
                width: '100%',
                padding: '0.62rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--lm-slate-300)',
                fontSize: '0.94rem',
              }}
            />
          </div>

          <div>
            <label htmlFor="prof-email" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Email Address
            </label>
            <input
              id="prof-email"
              type="email"
              disabled
              value={profile?.email ?? user?.email ?? ''}
              style={{
                width: '100%',
                padding: '0.62rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--lm-slate-200)',
                backgroundColor: 'var(--lm-slate-100)',
                color: 'var(--lm-slate-500)',
                fontSize: '0.94rem',
              }}
            />
          </div>

          <div>
            <label htmlFor="prof-phone" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Mobile Number (India)
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              style={{
                width: '100%',
                padding: '0.62rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--lm-slate-300)',
                fontSize: '0.94rem',
              }}
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
      <ThemeSettingsCard />
    </AccountLayout>
  );
};
