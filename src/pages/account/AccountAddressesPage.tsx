import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, CheckCircle2, AlertCircle, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { AddressFormValues, AddressType, CustomerAddress } from '../../types/auth';
import {
  isValidIndianMobile,
  isValidIndianPinCode,
  normalizeIndianMobile,
} from '../../utils/validators';
import { AccountLayout } from './AccountLayout';

const EMPTY_FORM: AddressFormValues = {
  full_name: '',
  phone: '',
  house_building: '',
  street_area: '',
  city: '',
  state: '',
  pin_code: '',
  landmark: '',
  address_type: 'Home',
  is_default: false,
};

export const AccountAddressesPage: React.FC = () => {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressFormValues>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadAddresses = useCallback(async () => {
    if (!supabase || !user?.id) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      setErrorMsg(error.message);
    } else {
      setAddresses((data ?? []) as CustomerAddress[]);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  const openAddForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, is_default: addresses.length === 0 });
    setErrorMsg(null);
    setShowForm(true);
  };

  const openEditForm = (addr: CustomerAddress) => {
    setEditingId(addr.id);
    setForm({
      full_name: addr.full_name,
      phone: addr.phone,
      house_building: addr.house_building,
      street_area: addr.street_area,
      city: addr.city,
      state: addr.state,
      pin_code: addr.pin_code,
      landmark: addr.landmark ?? '',
      address_type: addr.address_type,
      is_default: addr.is_default,
    });
    setErrorMsg(null);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (form.full_name.trim().length < 2) {
      setErrorMsg('Please enter recipient full name.');
      return;
    }
    if (!isValidIndianMobile(form.phone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!form.house_building.trim() || !form.street_area.trim() || !form.city.trim() || !form.state.trim()) {
      setErrorMsg('Please complete all required address fields.');
      return;
    }
    if (!isValidIndianPinCode(form.pin_code)) {
      setErrorMsg('Please enter a valid 6-digit Indian PIN code (cannot start with 0).');
      return;
    }
    if (!supabase || !user?.id) return;

    const payload = {
      user_id: user.id,
      full_name: form.full_name.trim(),
      phone: normalizeIndianMobile(form.phone),
      house_building: form.house_building.trim(),
      street_area: form.street_area.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pin_code: form.pin_code.trim(),
      landmark: form.landmark.trim() || null,
      address_type: form.address_type,
      is_default: form.is_default,
    };

    setSubmitting(true);
    const { error } = editingId
      ? await supabase.from('addresses').update(payload).eq('id', editingId).eq('user_id', user.id)
      : await supabase.from('addresses').insert(payload);
    setSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setShowForm(false);
    setEditingId(null);
    setSuccessMsg(editingId ? 'Address updated.' : 'Address added.');
    await loadAddresses();
  };

  const handleDelete = async (id: string) => {
    if (!supabase || !user?.id) return;
    setErrorMsg(null);
    const { error } = await supabase.from('addresses').delete().eq('id', id).eq('user_id', user.id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg('Address deleted.');
    await loadAddresses();
  };

  const handleSetDefault = async (id: string) => {
    if (!supabase || !user?.id) return;
    setErrorMsg(null);
    const { error } = await supabase
      .from('addresses')
      .update({ is_default: true })
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg('Default delivery address updated.');
    await loadAddresses();
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.58rem 0.8rem',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--lm-slate-300)',
    fontSize: '0.9rem',
  };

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
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h1 className="section-title" style={{ fontSize: '1.5rem' }}>My Addresses</h1>
            <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
              Manage your saved Indian delivery addresses.
            </p>
          </div>
          {!showForm && (
            <button type="button" className="btn btn-primary btn-sm" onClick={openAddForm}>
              <Plus size={16} />
              <span>Add New Address</span>
            </button>
          )}
        </div>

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

        {showForm && (
          <form
            onSubmit={handleSave}
            style={{
              backgroundColor: 'var(--lm-slate-50)',
              border: '1px solid var(--lm-slate-200)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.25rem',
              marginBottom: '1.5rem',
            }}
          >
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '1rem' }}>
              {editingId ? 'Edit Address' : 'Add Delivery Address'}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Full Name *</label>
                <input type="text" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Mobile Number *</label>
                <input type="tel" required placeholder="10-digit mobile" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>House / Building *</label>
                <input type="text" required value={form.house_building} onChange={(e) => setForm({ ...form, house_building: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Street / Area *</label>
                <input type="text" required value={form.street_area} onChange={(e) => setForm({ ...form, street_area: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>City *</label>
                <input type="text" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>State *</label>
                <input type="text" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>PIN Code *</label>
                <input type="text" required maxLength={6} placeholder="6-digit PIN" value={form.pin_code} onChange={(e) => setForm({ ...form, pin_code: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Landmark (Optional)</label>
                <input type="text" value={form.landmark} onChange={(e) => setForm({ ...form, landmark: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Address Type</label>
                <select value={form.address_type} onChange={(e) => setForm({ ...form, address_type: e.target.value as AddressType })} style={inputStyle}>
                  <option value="Home">Home</option>
                  <option value="Work">Work</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.9rem', fontSize: '0.88rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} />
              <span>Set as default delivery address</span>
            </label>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.1rem' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Address'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>Loading saved addresses...</p>
        ) : addresses.length === 0 ? (
          <div style={{ textAlign: 'center', paddingBlock: '2rem', color: 'var(--lm-slate-500)' }}>
            <MapPin size={32} style={{ marginInline: 'auto', opacity: 0.5 }} />
            <p style={{ marginTop: '0.5rem', fontWeight: 600 }}>No addresses saved yet</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            {addresses.map((addr) => (
              <div
                key={addr.id}
                style={{
                  border: addr.is_default ? '2px solid var(--lm-blue-600)' : '1px solid var(--lm-slate-200)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.4rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-blue">{addr.address_type}</span>
                  {addr.is_default && <span className="badge badge-emerald">Default</span>}
                </div>
                <strong style={{ fontSize: '0.98rem', marginTop: '0.25rem' }}>{addr.full_name}</strong>
                <p style={{ fontSize: '0.86rem', color: 'var(--lm-slate-600)' }}>
                  {addr.house_building}, {addr.street_area}
                  {addr.landmark ? `, Near ${addr.landmark}` : ''}
                  <br />
                  {addr.city}, {addr.state} — <strong>{addr.pin_code}</strong>
                  <br />
                  Mobile: +91 {addr.phone}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: 'auto', paddingTop: '0.6rem' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditForm(addr)}>
                    <Pencil size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: 'var(--lm-red-600)' }}
                    onClick={() => handleDelete(addr.id)}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                  {!addr.is_default && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleSetDefault(addr.id)}>
                      Set Default
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AccountLayout>
  );
};
