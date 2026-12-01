import React from 'react';
import { Link } from 'react-router-dom';
import { X, Trash2, Plus, Minus, ShoppingBag, Info } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { VENDORS } from '../../data/vendors';
import { formatInr } from '../../utils/formatters';

export const CartDrawer: React.FC = () => {
  const { items, isCartOpen, closeCart, updateQuantity, removeFromCart, subtotalInr, showToast } =
    useCart();

  if (!isCartOpen) return null;

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart Preview"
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
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Cart Preview</h2>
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
                Browse local shops and add products to preview your cart.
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {items.map(({ product, quantity }) => {
                const vendor = VENDORS.find((v) => v.id === product.vendorId);
                return (
                  <div
                    key={product.id}
                    style={{
                      display: 'flex',
                      gap: '0.75rem',
                      padding: '0.75rem',
                      border: '1px solid var(--lm-slate-200)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      style={{
                        width: 68,
                        height: 68,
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
                          fontSize: '0.88rem',
                          display: 'block',
                          color: 'var(--lm-slate-900)',
                        }}
                      >
                        {product.name}
                      </Link>
                      {vendor && (
                        <Link
                          to={`/shop/${vendor.slug}`}
                          onClick={closeCart}
                          style={{
                            fontSize: '0.76rem',
                            color: 'var(--lm-blue-700)',
                            fontWeight: 500,
                            display: 'inline-block',
                          }}
                        >
                          Sold by {vendor.name}
                        </Link>
                      )}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginTop: '0.5rem',
                        }}
                      >
                        <span style={{ fontWeight: 700, color: 'var(--lm-blue-800)' }}>
                          {formatInr(product.priceInr * quantity)}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '0.25rem 0.45rem' }}
                            onClick={() => updateQuantity(product.id, quantity - 1)}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={12} />
                          </button>
                          <span style={{ fontSize: '0.85rem', fontWeight: 600, minWidth: 20, textAlign: 'center' }}>
                            {quantity}
                          </span>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '0.25rem 0.45rem' }}
                            onClick={() => updateQuantity(product.id, quantity + 1)}
                            disabled={quantity >= product.stockCount}
                            aria-label="Increase quantity"
                          >
                            <Plus size={12} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '0.25rem 0.4rem', color: 'var(--lm-red-600)' }}
                            onClick={() => removeFromCart(product.id)}
                            aria-label="Remove item"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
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
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.45rem',
                fontSize: '0.78rem',
                color: 'var(--lm-blue-800)',
                backgroundColor: 'var(--lm-blue-50)',
                padding: '0.55rem 0.7rem',
                borderRadius: 'var(--radius-sm)',
                marginBottom: '0.85rem',
              }}
            >
              <Info size={15} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Frontend preview mode: Live Razorpay &amp; COD checkout will be enabled once backend
                integration is connected.
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 700,
                fontSize: '1.05rem',
                marginBottom: '0.85rem',
              }}
            >
              <span>Estimated Subtotal</span>
              <span>{formatInr(subtotalInr)}</span>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() =>
                showToast('Checkout & Razorpay payments will be enabled in the backend stage.')
              }
            >
              Checkout (Coming in Backend Stage)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
