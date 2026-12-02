import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, AlertCircle, CheckCircle2, Search } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';
import { CATEGORIES } from '../../../data/categories';
import { formatInr } from '../../../utils/formatters';
import { VendorDashboardLayout } from './VendorDashboardLayout';

interface VendorProductRow {
  id: string;
  shop_id: string | null;
  owner_user_id: string | null;
  vendor_id: string;
  vendor_name: string;
  name: string;
  description: string | null;
  category_slug: string;
  price_inr: number;
  compare_at_price_inr: number | null;
  stock_quantity: number;
  image_url: string | null;
  is_active: boolean;
  approval_status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMG_BYTES = 2 * 1024 * 1024;

export const VendorProductsPage: React.FC = () => {
  const { user } = useAuth();
  const [shop, setShop] = useState<{ id: string; name: string } | null>(null);
  const [products, setProducts] = useState<VendorProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [categorySlug, setCategorySlug] = useState(CATEGORIES[0]?.slug ?? 'groceries');
  const [priceInr, setPriceInr] = useState('');
  const [compareAtInr, setCompareAtInr] = useState('');
  const [stockQty, setStockQty] = useState('10');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [shopRes, prodRes] = await Promise.all([
      supabase.from('shops').select('id, name').eq('vendor_id', user.id).maybeSingle(),
      supabase
        .from('catalog_products')
        .select('*')
        .eq('owner_user_id', user.id)
        .order('submitted_at', { ascending: false }),
    ]);

    if (shopRes.data) setShop(shopRes.data as { id: string; name: string });
    setProducts((prodRes.data ?? []) as VendorProductRow[]);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== 'all' && p.approval_status !== statusFilter) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, search, statusFilter]);

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setCategorySlug(CATEGORIES[0]?.slug ?? 'groceries');
    setPriceInr('');
    setCompareAtInr('');
    setStockQty('10');
    setDescription('');
    setImageUrl(null);
    setErrorMsg(null);
    setShowForm(true);
  };

  const openEdit = (p: VendorProductRow) => {
    setEditingId(p.id);
    setName(p.name);
    setCategorySlug(p.category_slug);
    setPriceInr(String(p.price_inr));
    setCompareAtInr(p.compare_at_price_inr ? String(p.compare_at_price_inr) : '');
    setStockQty(String(p.stock_quantity));
    setDescription(p.description ?? '');
    setImageUrl(p.image_url);
    setErrorMsg(null);
    setShowForm(true);
  };

  const handleImageUpload = async (file?: File) => {
    if (!file || !supabase || !user?.id) return;
    setErrorMsg(null);
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrorMsg('Only JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > MAX_IMG_BYTES) {
      setErrorMsg('Product image must be 2 MB or smaller.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
    const path = `${user.id}/prod-${Date.now()}.${ext}`;
    setUploading(true);
    const { error: upErr } = await supabase.storage
      .from('product-images')
      .upload(path, file, { upsert: true, contentType: file.type });
    setUploading(false);

    if (upErr) {
      setErrorMsg(upErr.message);
      return;
    }

    const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(path);
    setImageUrl(urlData.publicUrl);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!supabase || !user?.id || !shop) return;

    const price = Number(priceInr);
    const compareAt = compareAtInr ? Number(compareAtInr) : null;
    const stock = Number(stockQty);

    if (name.trim().length < 2) {
      setErrorMsg('Product name must be at least 2 characters.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setErrorMsg('Price must be greater than ₹0.');
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setErrorMsg('Stock quantity must be 0 or greater.');
      return;
    }

    setSaving(true);
    if (editingId) {
      const { error } = await supabase
        .from('catalog_products')
        .update({
          name: name.trim(),
          category_slug: categorySlug,
          price_inr: price,
          compare_at_price_inr: compareAt,
          stock_quantity: stock,
          description: description.trim() || null,
          image_url: imageUrl,
        })
        .eq('id', editingId)
        .eq('owner_user_id', user.id);
      setSaving(false);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setSuccessMsg('Product updated.');
    } else {
      const newId = `vp-${crypto.randomUUID().slice(0, 8)}`;
      const { error } = await supabase.from('catalog_products').insert({
        id: newId,
        shop_id: shop.id,
        owner_user_id: user.id,
        vendor_id: shop.id,
        vendor_name: shop.name,
        name: name.trim(),
        category_slug: categorySlug,
        price_inr: price,
        compare_at_price_inr: compareAt,
        stock_quantity: stock,
        description: description.trim() || null,
        image_url: imageUrl,
        is_active: true,
        approval_status: 'pending',
      });
      setSaving(false);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setSuccessMsg('Product submitted for admin approval.');
    }

    setShowForm(false);
    await loadData();
  };

  const handleDelete = async (id: string) => {
    if (!supabase || !user?.id) return;
    const { error } = await supabase
      .from('catalog_products')
      .delete()
      .eq('id', id)
      .eq('owner_user_id', user.id);
    setConfirmDeleteId(null);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg('Product deleted.');
    await loadData();
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.58rem 0.8rem',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--lm-slate-300)',
    fontSize: '0.9rem',
    backgroundColor: 'var(--lm-white)',
  };

  return (
    <VendorDashboardLayout>
      <div
        style={{
          backgroundColor: 'var(--lm-white)',
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h1 className="section-title" style={{ fontSize: '1.5rem' }}>
              Vendor Products &amp; Inventory
            </h1>
            <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.88rem', marginTop: '0.2rem' }}>
              New products require administrator approval before appearing to customers.
            </p>
          </div>
          {!showForm && (
            <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}>
              <Plus size={16} /> Add New Product
            </button>
          )}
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

        {showForm && (
          <form onSubmit={handleSave} style={{ backgroundColor: 'var(--lm-slate-50)', border: '1px solid var(--lm-slate-200)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '1rem' }}>
              {editingId ? 'Edit Product' : 'Submit New Product for Approval'}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Product Name *</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Category *</label>
                <select value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} style={inputStyle}>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Price (₹) *</label>
                <input type="number" min={1} required value={priceInr} onChange={(e) => setPriceInr(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Compare-at Price (₹)</label>
                <input type="number" min={1} value={compareAtInr} onChange={(e) => setCompareAtInr(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Stock Quantity *</label>
                <input type="number" min={0} required value={stockQty} onChange={(e) => setStockQty(e.target.value)} style={inputStyle} />
              </div>
            </div>

            <div style={{ marginTop: '0.85rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Description</label>
              <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} style={{ ...inputStyle, fontFamily: 'inherit', resize: 'vertical' }} />
            </div>

            <div style={{ marginTop: '0.85rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} />
                <span>{uploading ? 'Uploading...' : 'Upload Product Image'}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void handleImageUpload(e.target.files?.[0])} style={{ display: 'none' }} />
              </label>
              {imageUrl && <span className="badge badge-emerald">Image Ready</span>}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.1rem' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Submit for Approval'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Search & Filter */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '340px' }}>
            <Search size={15} color="var(--lm-slate-400)" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="search"
              placeholder="Search your products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ ...inputStyle, paddingLeft: '2rem' }}
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'pending' | 'approved' | 'rejected')} style={{ ...inputStyle, width: 'auto' }}>
            <option value="all">All Statuses</option>
            <option value="pending">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <p style={{ color: 'var(--lm-slate-500)' }}>Loading products...</p>
        ) : filtered.length === 0 ? (
          <p style={{ color: 'var(--lm-slate-500)', paddingBlock: '1.5rem' }}>
            No products found. Click "Add New Product" to submit your first item.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {filtered.map((p) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                  padding: '0.9rem 1rem',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--lm-slate-200)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong>{p.name}</strong>
                    <span
                      className={`badge ${
                        p.approval_status === 'approved'
                          ? 'badge-emerald'
                          : p.approval_status === 'rejected'
                            ? 'badge-red'
                            : 'badge-amber'
                      }`}
                    >
                      {p.approval_status.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--lm-slate-600)', marginTop: '0.2rem' }}>
                    {formatInr(Number(p.price_inr))} • Stock: <strong>{p.stock_quantity}</strong>
                    {p.rejection_reason ? ` • Reason: ${p.rejection_reason}` : ''}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(p)}>
                    <Pencil size={13} /> Edit
                  </button>
                  {confirmDeleteId === p.id ? (
                    <>
                      <button type="button" className="btn btn-sm" style={{ backgroundColor: 'var(--lm-red-600)', color: '#fff' }} onClick={() => void handleDelete(p.id)}>
                        Confirm
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDeleteId(null)}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--lm-red-600)' }} onClick={() => setConfirmDeleteId(p.id)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </VendorDashboardLayout>
  );
};
