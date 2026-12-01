import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, Store, ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { VENDORS } from '../../data/vendors';
import { formatInr } from '../../utils/formatters';
import {
  FREE_DELIVERY_THRESHOLD_INR,
  groupCartByVendor,
} from '../../utils/cartPricing';
import { EmptyState } from '../../components/common/EmptyState';

export const CartPage: React.FC = () => {
  const { items, subtotalInr, updateQuantity, removeFromCart, cartSyncing } = useCart();
  const navigate = useNavigate();

  const vendorGroups = useMemo(() => groupCartByVendor(items, VENDORS), [items]);
  const totalDeliveryFee = useMemo(
    () => vendorGroups.reduce((sum, g) => sum + g.deliveryFeeInr, 0),
    [vendorGroups]
  );

  if (cartSyncing) {
    return (
      <div className="container section" style={{ textAlign: 'center', paddingBlock: '4rem' }}>
        <p style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>Syncing your shopping cart...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container section">
        <EmptyState
          title="Your shopping cart is empty"
          description="Explore verified neighborhood shops and add items to your cart."
          actionLabel="Browse Products"
          actionTo="/products"
        />
      </div>
    );
  }

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1 className="section-title">Shopping Cart</h1>
          <p className="section-subtitle">
            Items are grouped by vendor shop. Orders from multiple shops split cleanly at checkout.
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.75rem',
          alignItems: 'start',
        }}
      >
        {/* Left: Grouped Vendor Carts */}
        <div style={{ gridColumn: 'span 2 / span 2', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {vendorGroups.map((group) => (
            <div
              key={group.vendorId}
              style={{
                backgroundColor: 'var(--lm-white)',
                border: '1px solid var(--lm-slate-200)',
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  backgroundColor: 'var(--lm-blue-50)',
                  padding: '0.85rem 1.25rem',
                  borderBottom: '1px solid #bfdbfe',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                }}
              >
                <Link
                  to={`/shop/${group.vendorSlug}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, color: 'var(--lm-blue-800)' }}
                >
                  <Store size={17} />
                  <span>{group.vendorName}</span>
                </Link>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--lm-slate-600)' }}>
                  {group.deliveryFeeInr === 0
                    ? 'Free Delivery Unlocked'
                    : `Delivery: ${formatInr(group.deliveryFeeInr)} (Free above ${formatInr(FREE_DELIVERY_THRESHOLD_INR)})`}
                </span>
              </div>

              <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {group.items.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      paddingBottom: '0.9rem',
                      borderBottom: '1px solid var(--lm-slate-100)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', minWidth: 220, flex: 1 }}>
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        style={{ width: 76, height: 76, objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                      />
                      <div>
                        <Link to={`/product/${product.id}`} style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--lm-slate-900)' }}>
                          {product.name}
                        </Link>
                        <div style={{ fontSize: '0.82rem', color: 'var(--lm-slate-500)', marginTop: '0.2rem' }}>
                          {formatInr(product.priceInr)} each • {product.stockCount} in stock
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--lm-slate-300)', borderRadius: 'var(--radius-md)' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => void updateQuantity(product.id, quantity - 1)}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <span style={{ paddingInline: '0.7rem', fontWeight: 700 }}>{quantity}</span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => void updateQuantity(product.id, quantity + 1)}
                          disabled={quantity >= product.stockCount}
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <span style={{ fontWeight: 800, minWidth: 78, textAlign: 'right' }}>
                        {formatInr(product.priceInr * quantity)}
                      </span>

                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--lm-red-600)' }}
                        onClick={() => void removeFromCart(product.id)}
                        aria-label="Remove item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Right: Summary */}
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
            Order Summary
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.92rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--lm-slate-600)' }}>
              <span>Items Subtotal</span>
              <span>{formatInr(subtotalInr)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--lm-slate-600)' }}>
              <span>Delivery Charges ({vendorGroups.length} shop{vendorGroups.length > 1 ? 's' : ''})</span>
              <span>{totalDeliveryFee === 0 ? 'Free' : formatInr(totalDeliveryFee)}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 800,
                fontSize: '1.15rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--lm-slate-200)',
                marginTop: '0.35rem',
              }}
            >
              <span>Grand Total</span>
              <span>{formatInr(subtotalInr + totalDeliveryFee)}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '1.25rem' }}
            onClick={() => navigate('/checkout')}
          >
            <ShoppingBag size={18} />
            <span>Proceed to Checkout</span>
            <ArrowRight size={16} />
          </button>

          <p style={{ fontSize: '0.78rem', color: 'var(--lm-slate-500)', marginTop: '0.75rem', textAlign: 'center' }}>
            Apply coupon codes (`LOCAL10`, `WELCOME100`) on the checkout page.
          </p>
        </aside>
      </div>
    </div>
  );
};
