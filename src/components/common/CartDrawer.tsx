import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Trash2, Plus, Minus, ShoppingBag, Store } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { VENDORS } from '../../data/vendors';
import { formatInr } from '../../utils/formatters';
import { groupCartByVendor } from '../../utils/cartPricing';

export const CartDrawer: React.FC = () => {
  const { items, isCartOpen, closeCart, updateQuantity, removeFromCart, subtotalInr } =
    useCart();
  const navigate = useNavigate();

  const vendorGroups = useMemo(() => groupCartByVendor(items, VENDORS), [items]);
  const totalDeliveryFee = useMemo(
    () => vendorGroups.reduce((sum, g) => sum + g.deliveryFeeInr, 0),
    [vendorGroups]
  );

  if (!isCartOpen) return null;

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      onClick={closeCart}
    >
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--lm-slate-200)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShoppingBag size={20} color="var(--lm-blue-700)" />
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Shopping Cart</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={closeCart}
            aria-label="Close cart"
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 1.25rem' }}>
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', paddingBlock: '3rem' }}>
              <ShoppingBag size={42} color="var(--lm-slate-300)" style={{ marginInline: 'auto' }} />
              <p style={{ marginTop: '0.75rem', fontWeight: 600 }}>Your cart is empty</p>
              <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.88rem', marginTop: '0.25rem' }}>
                Browse local shops and add products to your cart.
              </p>
              <Link
                to="/products"
                className="btn btn-primary btn-sm"
                style={{ marginTop: '1rem' }}
                onClick={closeCart}
              >
                Browse Products
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              {vendorGroups.map((group) => (
                <div
                  key={group.vendorId}
                  style={{
                    border: '1px solid var(--lm-slate-200)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: 'var(--lm-slate-50)',
                      padding: '0.55rem 0.75rem',
                      borderBottom: '1px solid var(--lm-slate-200)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.8rem',
                    }}
                  >
                    <Link
                      to={`/shop/${group.vendorSlug}`}
                      onClick={closeCart}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        fontWeight: 700,
                        color: 'var(--lm-blue-700)',
                      }}
                    >
                      <Store size={14} />
                      <span>{group.vendorName}</span>
                    </Link>
                    <span style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>
                      {group.deliveryFeeInr === 0 ? 'Free Delivery' : `Delivery: ${formatInr(group.deliveryFeeInr)}`}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', padding: '0.75rem' }}>
                    {group.items.map(({ product, quantity }) => (
                      <div key={product.id} style={{ display: 'flex', gap: '0.7rem' }}>
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          style={{
                            width: 60,
                            height: 60,
                            objectFit: 'cover',
                            borderRadius: 'var(--radius-sm)',
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <Link
                            to={`/product/${product.id}`}
                            onClick={closeCart}
                            style={{
                              fontWeight: 600,
                              fontSize: '0.86rem',
                              display: 'block',
                              color: 'var(--lm-slate-900)',
                            }}
                          >
                            {product.name}
                          </Link>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              marginTop: '0.45rem',
                            }}
                          >
                            <span style={{ fontWeight: 700, color: 'var(--lm-blue-800)', fontSize: '0.9rem' }}>
                              {formatInr(product.priceInr * quantity)}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: '0.2rem 0.4rem' }}
                                onClick={() => void updateQuantity(product.id, quantity - 1)}
                                aria-label="Decrease quantity"
                              >
                                <Minus size={12} />
                              </button>
                              <span style={{ fontSize: '0.84rem', fontWeight: 600, minWidth: 20, textAlign: 'center' }}>
                                {quantity}
                              </span>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: '0.2rem 0.4rem' }}
                                onClick={() => void updateQuantity(product.id, quantity + 1)}
                                disabled={quantity >= product.stockCount}
                                aria-label="Increase quantity"
                              >
                                <Plus size={12} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '0.2rem 0.35rem', color: 'var(--lm-red-600)' }}
                                onClick={() => void removeFromCart(product.id)}
                                aria-label="Remove item"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div
            style={{
              padding: '1rem 1.25rem',
              borderTop: '1px solid var(--lm-slate-200)',
              backgroundColor: 'var(--lm-slate-50)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', color: 'var(--lm-slate-600)', marginBottom: '0.3rem' }}>
              <span>Items Subtotal</span>
              <span>{formatInr(subtotalInr)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', color: 'var(--lm-slate-600)', marginBottom: '0.55rem' }}>
              <span>Delivery ({vendorGroups.length} shop{vendorGroups.length > 1 ? 's' : ''})</span>
              <span>{totalDeliveryFee === 0 ? 'Free' : formatInr(totalDeliveryFee)}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 800,
                fontSize: '1.05rem',
                marginBottom: '0.85rem',
              }}
            >
              <span>Estimated Total</span>
              <span>{formatInr(subtotalInr + totalDeliveryFee)}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  closeCart();
                  navigate('/cart');
                }}
              >
                View Full Cart
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  closeCart();
                  navigate('/checkout');
                }}
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
