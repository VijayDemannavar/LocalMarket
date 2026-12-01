import React from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  CheckCircle2,
  ShieldCheck,
  CreditCard,
  BarChart3,
  Truck,
  Info,
} from 'lucide-react';
import { useCart } from '../context/CartContext';

export const BecomeVendorPage: React.FC = () => {
  const { showToast } = useCart();

  return (
    <div>
      <section className="hero-section">
        <div className="container" style={{ maxWidth: '860px' }}>
          <span
            className="badge"
            style={{ backgroundColor: 'rgba(255,255,255,0.16)', color: '#fde68a' }}
          >
            Vendor Annual Membership
          </span>
          <h1 className="hero-title">Grow Your Local Business on LOCAL MARKET</h1>
          <p className="hero-desc">
            Launch a dedicated online shop for just <strong>₹999 per year</strong> (12 months
            validity). Manage your own products, accept UPI/Cards/COD, and fulfill via
            Self-Delivery or Delivery Partners.
          </p>
        </div>
      </section>

      <div className="container section">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2rem',
            alignItems: 'start',
          }}
        >
          {/* Plan Card */}
          <div
            style={{
              backgroundColor: 'var(--lm-white)',
              border: '2px solid var(--lm-blue-600)',
              borderRadius: 'var(--radius-xl)',
              padding: '2rem',
              boxShadow: 'var(--shadow-md)',
            }}
          >
            <span className="badge badge-blue">Annual Vendor Plan</span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', marginTop: '0.85rem' }}>
              <span style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--lm-blue-900)' }}>
                ₹999
              </span>
              <span style={{ color: 'var(--lm-slate-500)', fontWeight: 600 }}>/ 12 months</span>
            </div>
            <p style={{ color: 'var(--lm-slate-600)', fontSize: '0.92rem', marginTop: '0.5rem' }}>
              12-month validity starts after payment verification and administrator approval.
            </p>

            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '1.5rem 0',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                fontSize: '0.92rem',
              }}
            >
              {[
                'Dedicated shop URL (/shop/your-business)',
                'Isolated vendor product & inventory dashboard',
                'Supports Self-Delivery & Delivery Partner tracking',
                'Shop-specific discount coupons & customer reviews',
                'Sales analytics & order notifications',
              ].map((feat) => (
                <li key={feat} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={17} color="var(--lm-emerald-600)" style={{ flexShrink: 0 }} />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.5rem',
                padding: '0.75rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--lm-blue-50)',
                color: 'var(--lm-blue-900)',
                fontSize: '0.82rem',
                marginBottom: '1.25rem',
              }}
            >
              <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Stage 2 Frontend Preview: Live vendor registration and ₹999 Razorpay subscription
                checkout will be enabled in the backend integration stage.
              </span>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={() =>
                showToast('Vendor registration & ₹999 Razorpay flow will be enabled in Stage 5.')
              }
            >
              <Store size={18} />
              <span>Apply as Vendor (Coming Soon)</span>
            </button>
          </div>

          {/* Onboarding Steps */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h2 className="section-title">How Vendor Onboarding Works</h2>
            {[
              {
                icon: Store,
                step: '1. Create Your Shop Profile',
                desc: 'Register your account and submit your shop name, category, location, and delivery preferences.',
              },
              {
                icon: CreditCard,
                step: '2. Complete ₹999 Annual Payment',
                desc: 'Pay securely via Razorpay (UPI, Debit/Credit Card, Net Banking, or Wallet) with server-side signature verification.',
              },
              {
                icon: ShieldCheck,
                step: '3. Administrator Verification',
                desc: 'Our admin team reviews your verified payment and approves your shop. Your 12-month clock starts upon approval.',
              },
              {
                icon: Truck,
                step: '4. Upload Products & Fulfill Orders',
                desc: 'Publish your catalog and deliver orders via self-delivery or your preferred delivery partner.',
              },
              {
                icon: BarChart3,
                step: '5. Track Revenue & Analytics',
                desc: 'Monitor top-selling items, ratings, and monthly revenue from your private vendor portal.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  style={{
                    backgroundColor: 'var(--lm-white)',
                    border: '1px solid var(--lm-slate-200)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '1.15rem',
                    display: 'flex',
                    gap: '0.9rem',
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--lm-blue-50)',
                      color: 'var(--lm-blue-700)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{item.step}</h3>
                    <p style={{ fontSize: '0.88rem', color: 'var(--lm-slate-600)', marginTop: '0.25rem' }}>
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}

            <div style={{ marginTop: '0.5rem' }}>
              <Link to="/vendors" className="btn btn-outline">
                Explore Existing Sample Shops
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
