import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Store, Upload, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase, SUPABASE_CONFIG_ERROR } from '../../lib/supabase';
import { CATEGORIES } from '../../data/categories';
import {
  isValidEmail,
  isValidIndianMobile,
  isValidIndianPinCode,
  normalizeIndianMobile,
} from '../../utils/validators';
import { VendorApplication } from '../../types/vendor';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';

const ALLOWED_DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_DOC_BYTES = 5 * 1024 * 1024;

export const VendorApplyPage: React.FC = () => {
  const { user, profile, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [existingApp, setExistingApp] = useState<VendorApplication | null>(null);
  const [checkingExisting, setCheckingExisting] = useState(true);

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [email, setEmail] = useState(profile?.email ?? user?.email ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [shopName, setShopName] = useState('');
  const [shopDescription, setShopDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState(CATEGORIES[0]?.slug ?? 'groceries');
  const [shopAddress, setShopAddress] = useState('');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [businessDetails, setBusinessDetails] = useState('');
  const [gstOrPan, setGstOrPan] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName((prev) => prev || profile.full_name);
      setEmail((prev) => prev || profile.email);
      setPhone((prev) => prev || profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!supabase || !user?.id) {
      setCheckingExisting(false);
      return;
    }

    supabase
      .from('vendor_applications')
      .select('*')
      .eq('applicant_id', user.id)
      .order('submitted_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setExistingApp(data as VendorApplication);
        setCheckingExisting(false);
      });
  }, [user?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isConfigured || !supabase || !user?.id) {
      setErrorMsg(SUPABASE_CONFIG_ERROR);
      return;
    }

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!isValidIndianMobile(phone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (shopName.trim().length < 3) {
      setErrorMsg('Proposed shop name must be at least 3 characters.');
      return;
    }
    if (shopDescription.trim().length < 15) {
      setErrorMsg('Please provide a short shop description (at least 15 characters).');
      return;
    }
    if (!shopAddress.trim() || !city.trim()) {
      setErrorMsg('Please enter your shop address and city.');
      return;
    }
    if (!isValidIndianPinCode(pinCode)) {
      setErrorMsg('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    if (docFile) {
      if (!ALLOWED_DOC_TYPES.includes(docFile.type)) {
        setErrorMsg('Supporting document must be a PDF, JPEG, PNG, or WebP file.');
        return;
      }
      if (docFile.size > MAX_DOC_BYTES) {
        setErrorMsg('Supporting document must be 5 MB or smaller.');
        return;
      }
    }

    setSubmitting(true);

    let uploadedDocPath: string | null = null;
    if (docFile) {
      const ext = docFile.name.split('.').pop()?.toLowerCase() ?? 'pdf';
      const storagePath = `${user.id}/doc-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('vendor-documents')
        .upload(storagePath, docFile, { contentType: docFile.type });

      if (uploadErr) {
        setSubmitting(false);
        setErrorMsg(`Document upload failed: ${uploadErr.message}`);
        return;
      }
      uploadedDocPath = storagePath;
    }

    const { error: insertErr } = await supabase.from('vendor_applications').insert({
      applicant_id: user.id,
      full_name: fullName.trim(),
      email: email.trim(),
      phone: normalizeIndianMobile(phone),
      proposed_shop_name: shopName.trim(),
      shop_description: shopDescription.trim(),
      category_slug: categorySlug,
      shop_address: shopAddress.trim(),
      city: city.trim(),
      pin_code: pinCode.trim(),
      business_details: businessDetails.trim() || null,
      gst_or_pan: gstOrPan.trim().toUpperCase() || null,
      supporting_document_url: uploadedDocPath,
    });

    setSubmitting(false);

    if (insertErr) {
      if (insertErr.code === '23505') {
        setErrorMsg('You already have a pending or approved vendor application.');
      } else {
        setErrorMsg(insertErr.message);
      }
      return;
    }

    navigate('/vendor/application-status', { replace: true });
  };

  if (checkingExisting) {
    return (
      <div className="container section" style={{ textAlign: 'center', paddingBlock: '4rem' }}>
        <p style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>
          Checking existing applications...
        </p>
      </div>
    );
  }

  if (existingApp && existingApp.status !== 'rejected') {
    return (
      <div className="container section" style={{ maxWidth: '640px' }}>
        <div
          style={{
            backgroundColor: 'var(--lm-white)',
            border: '1px solid var(--lm-slate-200)',
            borderRadius: 'var(--radius-xl)',
            padding: '2rem',
            textAlign: 'center',
          }}
        >
          <CheckCircle2 size={42} color="var(--lm-blue-700)" style={{ marginInline: 'auto' }} />
          <h1 className="section-title" style={{ marginTop: '0.75rem', fontSize: '1.5rem' }}>
            Application Already Submitted
          </h1>
          <p style={{ color: 'var(--lm-slate-600)', marginTop: '0.5rem' }}>
            Your application for <strong>{existingApp.proposed_shop_name}</strong> is currently{' '}
            <span className="badge badge-blue">{existingApp.status.toUpperCase()}</span>.
          </p>
          <div style={{ marginTop: '1.35rem', display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
            <Link to="/vendor/application-status" className="btn btn-primary">
              View Application Status
            </Link>
            {existingApp.status === 'approved' && (
              <Link to="/vendor/onboarding" className="btn btn-outline">
                Go to Shop Onboarding
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.6rem 0.85rem',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--lm-slate-300)',
    fontSize: '0.92rem',
    backgroundColor: 'var(--lm-white)',
  };

  return (
    <div className="container section" style={{ maxWidth: '760px' }}>
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <span className="badge badge-blue">Free Vendor Application • No Payment Required</span>
        <h1 className="section-title" style={{ marginTop: '0.5rem', fontSize: '1.7rem' }}>
          Apply to Sell on LOCAL MARKET
        </h1>
        <p style={{ color: 'var(--lm-slate-600)', fontSize: '0.94rem', marginTop: '0.35rem', marginBottom: '1.25rem' }}>
          Submit your business details for administrator review. An optional ₹999/year subscription
          plan is available only after your vendor application is approved.
        </p>

        {!isConfigured && <SupabaseNotice />}

        {existingApp?.status === 'rejected' && (
          <div
            style={{
              backgroundColor: '#fffbeb',
              border: '1px solid #fcd34d',
              color: '#92400e',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem 1rem',
              fontSize: '0.88rem',
              display: 'flex',
              gap: '0.55rem',
              marginBottom: '1.25rem',
            }}
          >
            <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Previous application was rejected:</strong>{' '}
              {existingApp.rejection_reason ?? 'Please update your details and re-apply.'}
            </div>
          </div>
        )}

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

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Applicant Full Name *
              </label>
              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Email Address *
              </label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Mobile Number (India) *
              </label>
              <input type="tel" required placeholder="10-digit mobile" value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Proposed Shop Name *
              </label>
              <input type="text" required placeholder="e.g., GreenBasket Organics" value={shopName} onChange={(e) => setShopName(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Shop Category *
              </label>
              <select value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} style={inputStyle}>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Shop Description *
            </label>
            <textarea
              rows={3}
              required
              placeholder="Describe the products your local business offers..."
              value={shopDescription}
              onChange={(e) => setShopDescription(e.target.value)}
              style={{ ...inputStyle, fontFamily: 'inherit', resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Shop Street Address *
            </label>
            <input type="text" required placeholder="Building, street, market area" value={shopAddress} onChange={(e) => setShopAddress(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.9rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                City *
              </label>
              <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                PIN Code *
              </label>
              <input type="text" required maxLength={6} placeholder="6-digit PIN" value={pinCode} onChange={(e) => setPinCode(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                GSTIN / PAN (Optional)
              </label>
              <input type="text" placeholder="Optional" value={gstOrPan} onChange={(e) => setGstOrPan(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Business Details (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Years in operation, FSSAI/trade license notes, or delivery capability..."
              value={businessDetails}
              onChange={(e) => setBusinessDetails(e.target.value)}
              style={{ ...inputStyle, fontFamily: 'inherit', resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Supporting Document (Optional — Shop License / GST / ID, PDF or Image max 5 MB)
            </label>
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={15} />
              <span>{docFile ? docFile.name : 'Choose Supporting Document'}</span>
              <input
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={submitting || !isConfigured}
            style={{ marginTop: '0.5rem' }}
          >
            <Store size={18} />
            <span>{submitting ? 'Submitting Application...' : 'Submit Vendor Application'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
