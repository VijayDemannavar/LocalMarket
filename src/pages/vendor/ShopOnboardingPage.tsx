import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, Upload, Store, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { CATEGORIES } from '../../data/categories';
import { ShopRecord } from '../../types/vendor';
import { isValidIndianMobile, isValidIndianPinCode, normalizeIndianMobile } from '../../utils/validators';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_ASSET_BYTES = 5 * 1024 * 1024;

export const ShopOnboardingPage: React.FC = () => {
  const { user } = useAuth();
  const [shop, setShop] = useState<ShopRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState('groceries');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [supportsSelfDelivery, setSupportsSelfDelivery] = useState(true);
  const [supportsDeliveryPartner, setSupportsDeliveryPartner] = useState(true);
  const [isActive, setIsActive] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState<'logo' | 'banner' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }

    supabase
      .from('shops')
      .select('*')
      .eq('vendor_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          const s = data as ShopRecord;
          setShop(s);
          setName(s.name);
          setDescription(s.description ?? '');
          setCategorySlug(s.category_slug);
          setAddress(s.address);
          setCity(s.city);
          setPinCode(s.pin_code);
          setContactPhone(s.contact_phone ?? '');
          setContactEmail(s.contact_email ?? '');
          setSupportsSelfDelivery(s.supports_self_delivery);
          setSupportsDeliveryPartner(s.supports_delivery_partner);
          setIsActive(s.is_active);
        }
        setLoading(false);
      });
  }, [user?.id]);

  const handleAssetUpload = async (kind: 'logo' | 'banner', file?: File) => {
    if (!file || !supabase || !user?.id || !shop) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrorMsg('Only JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > MAX_ASSET_BYTES) {
      setErrorMsg('Image must be 5 MB or smaller.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png';
    const path = `${user.id}/${kind}-${Date.now()}.${ext}`;

    setUploadingAsset(kind);
    const { error: uploadErr } = await supabase.storage
      .from('shop-assets')
      .upload(path, file, { upsert: true, contentType: file.type });

    if (uploadErr) {
      setUploadingAsset(null);
      setErrorMsg(uploadErr.message);
      return;
    }

    const { data: urlData } = supabase.storage.from('shop-assets').getPublicUrl(path);
    const updateCol = kind === 'logo' ? { logo_url: urlData.publicUrl } : { banner_url: urlData.publicUrl };

    const { error: updateErr } = await supabase
      .from('shops')
      .update(updateCol)
      .eq('id', shop.id)
      .eq('vendor_id', user.id);

    setUploadingAsset(null);
    if (updateErr) {
      setErrorMsg(updateErr.message);
      return;
    }

    setShop((prev) => (prev ? { ...prev, ...updateCol } : prev));
    setSuccessMsg(`Shop ${kind} updated successfully.`);
  };

  const handleSaveOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!supabase || !user?.id || !shop) return;

    if (name.trim().length < 3) {
      setErrorMsg('Shop name must be at least 3 characters.');
      return;
    }
    if (contactPhone.trim() && !isValidIndianMobile(contactPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian contact number.');
      return;
    }
    if (!isValidIndianPinCode(pinCode)) {
      setErrorMsg('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    if (!supportsSelfDelivery && !supportsDeliveryPartner) {
      setErrorMsg('Select at least one delivery mode (Self-Delivery or Delivery Partner).');
      return;
    }

    setSaving(true);
    const { data, error } = await supabase
      .from('shops')
      .update({
        name: name.trim(),
        description: description.trim() || null,
        category_slug: categorySlug,
        address: address.trim(),
        city: city.trim(),
        pin_code: pinCode.trim(),
        contact_phone: contactPhone.trim() ? normalizeIndianMobile(contactPhone) : null,
        contact_email: contactEmail.trim() || null,
        supports_self_delivery: supportsSelfDelivery,
        supports_delivery_partner: supportsDeliveryPartner,
        onboarding_completed: true,
        is_active: isActive,
      })
      .eq('id', shop.id)
      .eq('vendor_id', user.id)
      .select('*')
      .single();
    setSaving(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setShop(data as ShopRecord);
    setSuccessMsg('Shop onboarding saved! Your storefront is ready for Stage 7 product management.');
  };

  if (loading) {
    return (
      <div className="container section" style={{ textAlign: 'center', paddingBlock: '4rem' }}>
        <p style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>Loading shop onboarding...</p>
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
    <div className="container section" style={{ maxWidth: '820px' }}>
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <span className="badge badge-emerald">Approved Vendor • Shop Onboarding</span>
            <h1 className="section-title" style={{ marginTop: '0.45rem', fontSize: '1.65rem' }}>
              Set Up Your Online Shop
            </h1>
            <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
              Shop URL slug: <code>/shop/{shop?.slug}</code>
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Link to="/vendor/subscription/select" className="btn btn-outline btn-sm">
              <Sparkles size={15} /> Optional ₹999/yr Plan
            </Link>
            <Link to="/vendor/subscription" className="btn btn-ghost btn-sm">
              Subscription Status
            </Link>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" style={{ backgroundColor: 'var(--lm-red-50)', border: '1px solid #fecaca', color: 'var(--lm-red-600)', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.9rem', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <AlertCircle size={17} /> <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div role="status" style={{ backgroundColor: 'var(--lm-emerald-50)', border: '1px solid #a7f3d0', color: 'var(--lm-emerald-600)', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.9rem', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <CheckCircle2 size={17} /> <span>{successMsg}</span>
          </div>
        )}

        {/* Shop Logo & Banner Uploads */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', paddingBottom: '1.25rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--lm-slate-100)' }}>
          <div style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--lm-slate-200)' }}>
            <strong style={{ fontSize: '0.86rem', display: 'block', marginBottom: '0.5rem' }}>Shop Logo</strong>
            {shop?.logo_url && (
              <img src={shop.logo_url} alt="Shop logo" style={{ width: 64, height: 64, borderRadius: 'var(--radius-md)', objectFit: 'cover', marginBottom: '0.5rem' }} />
            )}
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} />
              <span>{uploadingAsset === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void handleAssetUpload('logo', e.target.files?.[0])} style={{ display: 'none' }} />
            </label>
          </div>

          <div style={{ padding: '1rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--lm-slate-200)' }}>
            <strong style={{ fontSize: '0.86rem', display: 'block', marginBottom: '0.5rem' }}>Shop Banner</strong>
            {shop?.banner_url && (
              <img src={shop.banner_url} alt="Shop banner" style={{ width: '100%', height: 64, borderRadius: 'var(--radius-md)', objectFit: 'cover', marginBottom: '0.5rem' }} />
            )}
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} />
              <span>{uploadingAsset === 'banner' ? 'Uploading...' : 'Upload Banner'}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void handleAssetUpload('banner', e.target.files?.[0])} style={{ display: 'none' }} />
            </label>
          </div>
        </div>

        <form onSubmit={handleSaveOnboarding} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Shop Name *</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Category *</label>
              <select value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} style={inputStyle}>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Shop Description</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} style={{ ...inputStyle, fontFamily: 'inherit', resize: 'vertical' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.9rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Address *</label>
              <input type="text" required value={address} onChange={(e) => setAddress(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>City *</label>
              <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>PIN Code *</label>
              <input type="text" required maxLength={6} value={pinCode} onChange={(e) => setPinCode(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Contact Phone</label>
              <input type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>Contact Email</label>
              <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', padding: '0.85rem', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--lm-slate-50)', border: '1px solid var(--lm-slate-200)' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.88rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={supportsSelfDelivery} onChange={(e) => setSupportsSelfDelivery(e.target.checked)} />
              <span>Support Vendor Self-Delivery</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.88rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={supportsDeliveryPartner} onChange={(e) => setSupportsDeliveryPartner(e.target.checked)} />
              <span>Support Delivery Partners</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.88rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <span>Mark Shop Active</span>
            </label>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginTop: '0.5rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              <span>{saving ? 'Saving...' : 'Save Shop Onboarding'}</span>
            </button>
            <Link to="/vendor/subscription/select" className="btn btn-outline">
              <Store size={16} />
              <span>Explore Optional ₹999/yr Plan</span>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};
