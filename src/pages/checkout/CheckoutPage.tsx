import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Plus,
  Tag,
  CreditCard,
  Banknote,
  ShieldCheck,
  AlertCircle,
  Store,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { supabase, SUPABASE_CONFIG_ERROR } from '../../lib/supabase';
import { createPhonePePayment, isPhonePeEnabled } from '../../services/phonepeService';
import { initiatePaytmTransaction, isPaytmEnabled } from '../../services/paytmService';
import { VENDORS } from '../../data/vendors';
import { AddressFormValues, AddressType, CustomerAddress } from '../../types/auth';
import { CouponRecord, PaymentMethod } from '../../types/orders';
import { calculateCouponDiscount, groupCartByVendor } from '../../utils/cartPricing';
import { formatInr } from '../../utils/formatters';
import {
  isValidIndianMobile,
  isValidIndianPinCode,
  normalizeIndianMobile,
} from '../../utils/validators';
import { EmptyState } from '../../components/common/EmptyState';

const EMPTY_ADDR: AddressFormValues = {
  full_name: '',
  phone: '',
  house_building: '',
  street_area: '',
  city: '',
  state: '',
  pin_code: '',
  landmark: '',
  address_type: 'Home',
  is_default: true,
};

export const CheckoutPage: React.FC = () => {
  const { user, profile, isConfigured } = useAuth();
  const { items, subtotalInr, clearCart, cartSyncing, cartSyncError } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddr, setNewAddr] = useState<AddressFormValues>(EMPTY_ADDR);
  const [savingAddress, setSavingAddress] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [idempotencyKey] = useState<string>(() => crypto.randomUUID());

  const vendorGroups = useMemo(() => groupCartByVendor(items, VENDORS), [items]);
  const totalDeliveryFee = useMemo(
    () => vendorGroups.reduce((sum, g) => sum + g.deliveryFeeInr, 0),
    [vendorGroups]
  );

  const { discountInr } = useMemo(
    () => calculateCouponDiscount(subtotalInr, appliedCoupon),
    [subtotalInr, appliedCoupon]
  );

  const grandTotalInr = Math.max(0, subtotalInr - discountInr) + totalDeliveryFee;

  const loadAddresses = useCallback(async () => {
    if (!supabase || !user?.id) {
      setLoadingAddresses(false);
      return;
    }
    setLoadingAddresses(true);
    const { data } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    const list = (data ?? []) as CustomerAddress[];
    setAddresses(list);
    if (list.length > 0) {
      setSelectedAddressId((prev) =>
        list.some((a) => a.id === prev) ? prev : list[0].id
      );
    } else {
      setShowNewAddress(true);
    }
    setLoadingAddresses(false);
  }, [user?.id]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  const handleSaveNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newAddr.full_name.trim().length < 2) {
      setErrorMsg('Please enter recipient full name.');
      return;
    }
    if (!isValidIndianMobile(newAddr.phone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (
      !newAddr.house_building.trim() ||
      !newAddr.street_area.trim() ||
      !newAddr.city.trim() ||
      !newAddr.state.trim()
    ) {
      setErrorMsg('Please complete all required address fields.');
      return;
    }
    if (!isValidIndianPinCode(newAddr.pin_code)) {
      setErrorMsg('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    if (!supabase || !user?.id) return;

    setSavingAddress(true);
    const { data, error } = await supabase
      .from('addresses')
      .insert({
        user_id: user.id,
        full_name: newAddr.full_name.trim(),
        phone: normalizeIndianMobile(newAddr.phone),
        house_building: newAddr.house_building.trim(),
        street_area: newAddr.street_area.trim(),
        city: newAddr.city.trim(),
        state: newAddr.state.trim(),
        pin_code: newAddr.pin_code.trim(),
        landmark: newAddr.landmark.trim() || null,
        address_type: newAddr.address_type,
        is_default: newAddr.is_default,
      })
      .select('*')
      .single();
    setSavingAddress(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    const created = data as CustomerAddress;
    setShowNewAddress(false);
    setNewAddr(EMPTY_ADDR);
    await loadAddresses();
    setSelectedAddressId(created.id);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    if (!supabase) {
      setCouponError(SUPABASE_CONFIG_ERROR);
      return;
    }

    const { data, error } = await supabase
      .from('coupons')
      .select('id, shop_id, code, discount_type, discount_value, min_order_inr, max_discount_inr, is_active')
      .eq('code', code)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) {
      setAppliedCoupon(null);
      setCouponError('Invalid or expired coupon code.');
      return;
    }

    const coupon = data as CouponRecord;
    const check = calculateCouponDiscount(subtotalInr, coupon);
    if (check.error) {
      setAppliedCoupon(null);
      setCouponError(check.error);
      return;
    }

    setAppliedCoupon(coupon);
  };

  const handlePlaceOrder = async () => {
    setErrorMsg(null);

    if (cartSyncing) {
      setErrorMsg('Your cart is still syncing. Please wait a moment before placing your order.');
      return;
    }

    if (!isConfigured || !supabase || !user) {
      setErrorMsg(SUPABASE_CONFIG_ERROR);
      return;
    }

    const selectedAddr = addresses.find((a) => a.id === selectedAddressId);
    if (!selectedAddr) {
      setErrorMsg('Please select or save a delivery address before placing your order.');
      return;
    }

    const shippingSnapshot = {
      full_name: selectedAddr.full_name,
      phone: selectedAddr.phone,
      house_building: selectedAddr.house_building,
      street_area: selectedAddr.street_area,
      city: selectedAddr.city,
      state: selectedAddr.state,
      pin_code: selectedAddr.pin_code,
      landmark: selectedAddr.landmark,
      address_type: selectedAddr.address_type,
    };

    const checkoutItems = items.map((i) => ({
      product_id: i.product.id,
      quantity: i.quantity,
      image_url: i.product.imageUrl,
    }));

    // Cash on Delivery Flow
    if (paymentMethod === 'cod') {
      setSubmitting(true);
      const { data, error } = await supabase.functions.invoke('place-cod-order', {
        body: {
          items: checkoutItems,
          shipping_address: shippingSnapshot,
          coupon_code: appliedCoupon?.code ?? null,
          idempotency_key: idempotencyKey,
        },
      });
      setSubmitting(false);

      const parsedData =
        typeof data === 'string'
          ? (JSON.parse(data) as { checkout_group_id?: string } | null)
          : (data as { checkout_group_id?: string } | null);
      const checkoutGroupId = parsedData?.checkout_group_id;

      if (error || !checkoutGroupId) {
        setErrorMsg(
          error?.message ??
            'Could not place COD order. Ensure Stage 5 SQL migration and Edge Functions are deployed.'
        );
        return;
      }

      await clearCart();
      navigate(`/checkout/success/${checkoutGroupId}`, { replace: true });
      return;
    }

    // PhonePe Payment Gateway Flow
    if (paymentMethod === 'phonepe') {
      if (!isPhonePeEnabled) {
        setErrorMsg(
          'PhonePe is not enabled yet. Set VITE_PHONEPE_ENABLED=true and configure PhonePe merchant secrets in Supabase Edge Functions.'
        );
        return;
      }
      setSubmitting(true);
      const { data: ppData, error: ppErr } = await createPhonePePayment({
        purpose: 'order_checkout',
        items: checkoutItems,
        shipping_address: shippingSnapshot,
        coupon_code: appliedCoupon?.code ?? null,
        idempotency_key: idempotencyKey,
        redirect_url: `${window.location.origin}/payment/status?gateway=phonepe`,
      });
      setSubmitting(false);

      if (ppErr || !ppData?.redirect_url) {
        setErrorMsg(ppErr ?? 'Unable to start PhonePe payment.');
        return;
      }
      window.location.href = ppData.redirect_url;
      return;
    }

    // Paytm Payment Gateway Flow
    if (paymentMethod === 'paytm') {
      if (!isPaytmEnabled) {
        setErrorMsg(
          'Paytm is not enabled yet. Set VITE_PAYTM_ENABLED=true and configure Paytm merchant secrets in Supabase Edge Functions.'
        );
        return;
      }
      setSubmitting(true);
      const { data: ptmData, error: ptmErr } = await initiatePaytmTransaction({
        purpose: 'order_checkout',
        items: checkoutItems,
        shipping_address: shippingSnapshot,
        coupon_code: appliedCoupon?.code ?? null,
        idempotency_key: idempotencyKey,
      });
      setSubmitting(false);

      if (ptmErr || !ptmData) {
        setErrorMsg(ptmErr ?? 'Unable to start Paytm payment.');
        return;
      }
      navigate(`/payment/status?gateway=paytm&txnId=${encodeURIComponent(ptmData.order_id)}`, {
        replace: true,
      });
    }
  };

  if (items.length === 0) {
    return (
      <div className="container section">
        <EmptyState
          title="Your cart is empty"
          description="Add products from local shops before proceeding to checkout."
          actionLabel="Browse Products"
          actionTo="/products"
        />
      </div>
    );
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.58rem 0.8rem',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--lm-slate-300)',
    fontSize: '0.9rem',
  };

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 className="section-title">Secure Checkout</h1>
          <p className="section-subtitle">
            Review your delivery address, apply coupons, and choose Razorpay or Cash on Delivery.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--lm-red-50)',
            border: '1px solid #fecaca',
            color: 'var(--lm-red-600)',
            borderRadius: 'var(--radius-md)',
            padding: '0.85rem 1rem',
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.55rem',
            marginBottom: '1.25rem',
          }}
        >
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: '1.75rem',
          alignItems: 'start',
        }}
      >
        {/* Left Column */}
        <div style={{ gridColumn: 'span 2 / span 2', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* 1. Customer Info */}
          <section
            style={{
              backgroundColor: 'var(--lm-white)',
              border: '1px solid var(--lm-slate-200)',
              borderRadius: 'var(--radius-xl)',
              padding: '1.35rem',
            }}
          >
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              1. Customer Information
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--lm-slate-600)' }}>
              <strong>{profile?.full_name ?? 'Customer'}</strong> • {profile?.email ?? user?.email}
              {profile?.phone ? ` • +91 ${profile.phone}` : ''}
            </p>
          </section>

          {/* 2. Delivery Address */}
          <section
            style={{
              backgroundColor: 'var(--lm-white)',
              border: '1px solid var(--lm-slate-200)',
              borderRadius: 'var(--radius-xl)',
              padding: '1.35rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <MapPin size={18} color="var(--lm-blue-700)" />
                <span>2. Select Delivery Address</span>
              </h2>
              {!showNewAddress && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowNewAddress(true)}>
                  <Plus size={14} /> Add New Address
                </button>
              )}
            </div>

            {loadingAddresses ? (
              <p style={{ color: 'var(--lm-slate-500)' }}>Loading saved addresses...</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem' }}>
                {addresses.map((addr) => {
                  const selected = addr.id === selectedAddressId;
                  return (
                    <label
                      key={addr.id}
                      style={{
                        border: selected ? '2px solid var(--lm-blue-700)' : '1px solid var(--lm-slate-200)',
                        backgroundColor: selected ? 'var(--lm-blue-50)' : 'var(--lm-white)',
                        borderRadius: 'var(--radius-lg)',
                        padding: '0.95rem',
                        cursor: 'pointer',
                        display: 'flex',
                        gap: '0.6rem',
                        alignItems: 'flex-start',
                      }}
                    >
                      <input
                        type="radio"
                        name="delivery-address"
                        checked={selected}
                        onChange={() => setSelectedAddressId(addr.id)}
                        style={{ marginTop: 4 }}
                      />
                      <div style={{ fontSize: '0.85rem' }}>
                        <div style={{ fontWeight: 700 }}>
                          {addr.full_name} <span className="badge badge-blue">{addr.address_type}</span>
                        </div>
                        <p style={{ color: 'var(--lm-slate-600)', marginTop: '0.25rem' }}>
                          {addr.house_building}, {addr.street_area}, {addr.city}, {addr.state} —{' '}
                          <strong>{addr.pin_code}</strong>
                        </p>
                        <p style={{ color: 'var(--lm-slate-500)', marginTop: '0.15rem' }}>
                          +91 {addr.phone}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {showNewAddress && (
              <form
                onSubmit={handleSaveNewAddress}
                style={{
                  marginTop: '1rem',
                  padding: '1rem',
                  backgroundColor: 'var(--lm-slate-50)',
                  border: '1px solid var(--lm-slate-200)',
                  borderRadius: 'var(--radius-lg)',
                }}
              >
                <h3 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: '0.85rem' }}>
                  Add Delivery Address
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
                  <input placeholder="Full Name *" required value={newAddr.full_name} onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })} style={inputStyle} />
                  <input placeholder="10-digit Mobile *" required value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} style={inputStyle} />
                  <input placeholder="House / Building *" required value={newAddr.house_building} onChange={(e) => setNewAddr({ ...newAddr, house_building: e.target.value })} style={inputStyle} />
                  <input placeholder="Street / Area *" required value={newAddr.street_area} onChange={(e) => setNewAddr({ ...newAddr, street_area: e.target.value })} style={inputStyle} />
                  <input placeholder="City *" required value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} style={inputStyle} />
                  <input placeholder="State *" required value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} style={inputStyle} />
                  <input placeholder="6-digit PIN Code *" required maxLength={6} value={newAddr.pin_code} onChange={(e) => setNewAddr({ ...newAddr, pin_code: e.target.value })} style={inputStyle} />
                  <input placeholder="Landmark (Optional)" value={newAddr.landmark} onChange={(e) => setNewAddr({ ...newAddr, landmark: e.target.value })} style={inputStyle} />
                  <select value={newAddr.address_type} onChange={(e) => setNewAddr({ ...newAddr, address_type: e.target.value as AddressType })} style={inputStyle}>
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.85rem' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={savingAddress}>
                    {savingAddress ? 'Saving...' : 'Save & Use Address'}
                  </button>
                  {addresses.length > 0 && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowNewAddress(false)}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>

          {/* 3. Payment Method */}
          <section
            style={{
              backgroundColor: 'var(--lm-white)',
              border: '1px solid var(--lm-slate-200)',
              borderRadius: 'var(--radius-xl)',
              padding: '1.35rem',
            }}
          >
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.9rem' }}>
              3. Payment Method
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.9rem' }}>
              <label
                style={{
                  border: paymentMethod === 'phonepe' ? '2px solid var(--lm-blue-700)' : '1px solid var(--lm-slate-200)',
                  backgroundColor: paymentMethod === 'phonepe' ? 'var(--lm-blue-50)' : 'var(--lm-white)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1rem',
                  cursor: 'pointer',
                  display: 'flex',
                  gap: '0.65rem',
                  alignItems: 'flex-start',
                }}
              >
                <input
                  type="radio"
                  name="payment-method"
                  checked={paymentMethod === 'phonepe'}
                  onChange={() => setPaymentMethod('phonepe')}
                  style={{ marginTop: 4 }}
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                    <CreditCard size={17} color="#5f259f" />
                    <span>PhonePe</span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--lm-slate-600)', marginTop: '0.25rem' }}>
                    Pay via PhonePe UPI, Cards, or Net Banking (Sandbox/Live).
                  </p>
                </div>
              </label>

              <label
                style={{
                  border: paymentMethod === 'paytm' ? '2px solid var(--lm-blue-700)' : '1px solid var(--lm-slate-200)',
                  backgroundColor: paymentMethod === 'paytm' ? 'var(--lm-blue-50)' : 'var(--lm-white)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1rem',
                  cursor: 'pointer',
                  display: 'flex',
                  gap: '0.65rem',
                  alignItems: 'flex-start',
                }}
              >
                <input
                  type="radio"
                  name="payment-method"
                  checked={paymentMethod === 'paytm'}
                  onChange={() => setPaymentMethod('paytm')}
                  style={{ marginTop: 4 }}
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                    <CreditCard size={17} color="#00baf2" />
                    <span>Paytm</span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--lm-slate-600)', marginTop: '0.25rem' }}>
                    Pay via Paytm Wallet, UPI, Cards, or Net Banking.
                  </p>
                </div>
              </label>

              <label
                style={{
                  border: paymentMethod === 'cod' ? '2px solid var(--lm-blue-700)' : '1px solid var(--lm-slate-200)',
                  backgroundColor: paymentMethod === 'cod' ? 'var(--lm-blue-50)' : 'var(--lm-white)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1rem',
                  cursor: 'pointer',
                  display: 'flex',
                  gap: '0.65rem',
                  alignItems: 'flex-start',
                }}
              >
                <input
                  type="radio"
                  name="payment-method"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  style={{ marginTop: 4 }}
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                    <Banknote size={17} color="var(--lm-emerald-600)" />
                    <span>Cash on Delivery (COD)</span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--lm-slate-600)', marginTop: '0.25rem' }}>
                    Pay in cash upon delivery to the vendor or delivery partner.
                  </p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Right Column: Order Summary & Coupon */}
        <aside
          style={{
            backgroundColor: 'var(--lm-white)',
            border: '1px solid var(--lm-slate-200)',
            borderRadius: 'var(--radius-xl)',
            padding: '1.5rem',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '1rem' }}>
            Order Summary ({vendorGroups.length} Vendor{vendorGroups.length > 1 ? 's' : ''})
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.15rem' }}>
            {vendorGroups.map((group) => (
              <div
                key={group.vendorId}
                style={{
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--lm-slate-50)',
                  border: '1px solid var(--lm-slate-200)',
                  fontSize: '0.84rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700, marginBottom: '0.35rem' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--lm-blue-800)' }}>
                    <Store size={14} /> {group.vendorName}
                  </span>
                  <span>{formatInr(group.subtotalInr)}</span>
                </div>
                {group.items.map(({ product, quantity }) => (
                  <div key={product.id} style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--lm-slate-600)' }}>
                    <span>{product.name} × {quantity}</span>
                    <span>{formatInr(product.priceInr * quantity)}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Coupon Form */}
          <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Tag size={14} color="var(--lm-slate-400)" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Coupon (e.g. LOCAL10)"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                style={{ ...inputStyle, paddingLeft: '2rem', textTransform: 'uppercase' }}
              />
            </div>
            <button type="submit" className="btn btn-outline btn-sm">
              Apply
            </button>
          </form>

          {couponError && (
            <p style={{ fontSize: '0.8rem', color: 'var(--lm-red-600)', marginBottom: '0.75rem' }}>
              {couponError}
            </p>
          )}
          {appliedCoupon && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', color: 'var(--lm-emerald-600)', marginBottom: '0.75rem', fontWeight: 600 }}>
              <span>Coupon {appliedCoupon.code} applied</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '0.15rem 0.4rem', fontSize: '0.76rem' }}
                onClick={() => {
                  setAppliedCoupon(null);
                  setCouponInput('');
                }}
              >
                Remove
              </button>
            </div>
          )}

          {/* Totals */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', borderTop: '1px solid var(--lm-slate-200)', paddingTop: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--lm-slate-600)' }}>
              <span>Items Subtotal</span>
              <span>{formatInr(subtotalInr)}</span>
            </div>
            {discountInr > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--lm-emerald-600)', fontWeight: 600 }}>
                <span>Coupon Discount</span>
                <span>−{formatInr(discountInr)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--lm-slate-600)' }}>
              <span>Delivery Charges</span>
              <span>{totalDeliveryFee === 0 ? 'Free' : formatInr(totalDeliveryFee)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.15rem', paddingTop: '0.65rem', borderTop: '1px solid var(--lm-slate-200)' }}>
              <span>Grand Total</span>
              <span>{formatInr(grandTotalInr)}</span>
            </div>
          </div>

          {cartSyncing && (
            <p
              role="status"
              style={{
                fontSize: '0.84rem',
                color: 'var(--lm-blue-700)',
                backgroundColor: 'var(--lm-blue-50)',
                padding: '0.6rem 0.75rem',
                borderRadius: 'var(--radius-md)',
                marginTop: '0.85rem',
                fontWeight: 600,
              }}
            >
              Syncing your cart items with your account...
            </p>
          )}

          {cartSyncError && (
            <p
              role="alert"
              style={{
                fontSize: '0.82rem',
                color: 'var(--lm-red-600)',
                marginTop: '0.75rem',
              }}
            >
              {cartSyncError}
            </p>
          )}

          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '1.25rem' }}
            disabled={submitting || cartSyncing}
            onClick={handlePlaceOrder}
          >
            <Lock size={16} />
            <span>
              {cartSyncing
                ? 'Syncing cart...'
                : submitting
                  ? 'Processing...'
                  : paymentMethod === 'cod'
                    ? `Place COD Order (${formatInr(grandTotalInr)})`
                    : paymentMethod === 'phonepe'
                      ? `Pay ${formatInr(grandTotalInr)} via PhonePe`
                      : `Pay ${formatInr(grandTotalInr)} via Paytm`}
            </span>
          </button>

          <p style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', fontSize: '0.78rem', color: 'var(--lm-slate-500)', marginTop: '0.75rem' }}>
            <ShieldCheck size={14} color="var(--lm-emerald-600)" />
            <span>Server-verified prices, stock &amp; signatures</span>
          </p>
        </aside>
      </div>
    </div>
  );
};
