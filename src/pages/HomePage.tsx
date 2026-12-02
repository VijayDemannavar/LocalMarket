import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  Store,
  Sparkles,
  Tag,
  CheckCircle2,
  Mail,
} from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { VENDORS } from '../data/vendors';
import { PRODUCTS } from '../data/products';
import { CategoryCard } from '../components/marketplace/CategoryCard';
import { VendorCard } from '../components/marketplace/VendorCard';
import { ProductCard } from '../components/marketplace/ProductCard';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export const HomePage: React.FC = () => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const { showToast } = useCart();
  const { profile } = useAuth();

  // Curated discovery: only featured vendors & trending products on homepage
  const featuredVendors = VENDORS.filter((v) => v.isFeatured).slice(0, 6);
  const trendingProducts = PRODUCTS.filter((p) => p.isTrending).slice(0, 8);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    showToast(`Subscribed ${newsletterEmail.trim()} to LOCAL MARKET updates (preview).`);
    setNewsletterEmail('');
  };

  return (
    <>
      {/* 6. Promotional Hero Banner */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <span
              className="badge"
              style={{
                backgroundColor: 'rgba(255,255,255,0.16)',
                color: '#fde68a',
                border: '1px solid rgba(255,255,255,0.22)',
              }}
            >
              <Sparkles size={13} />
              India’s Multi-Vendor Neighborhood Marketplace
            </span>
            <h1 className="hero-title">
              Shop Local, Support Trusted Neighborhood Businesses.
            </h1>
            <p className="hero-desc">
              Discover verified independent shops across 10+ categories—from organic groceries and
              fresh sourdough to handloom apparel, electronics, and handcrafted gifts.
            </p>
            <div className="hero-actions">
              <Link to="/vendors" className="btn btn-accent btn-lg">
                <span>Explore Local Shops</span>
                <ArrowRight size={18} />
              </Link>
              <Link
                to="/products"
                className="btn btn-lg"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  color: 'var(--lm-white)',
                  borderColor: 'rgba(255,255,255,0.3)',
                }}
              >
                Browse Curated Products
              </Link>
            </div>
          </div>

          <div className="hero-stats-card">
            <div>
              <div className="hero-stat-val">{VENDORS.length}+</div>
              <div className="hero-stat-label">Verified Local Shops</div>
            </div>
            <div>
              <div className="hero-stat-val">{PRODUCTS.length}+</div>
              <div className="hero-stat-label">Unique Local Products</div>
            </div>
            <div>
              <div className="hero-stat-val">₹999/yr</div>
              <div className="hero-stat-label">Vendor Annual Plan</div>
            </div>
            <div>
              <div className="hero-stat-val">2 Modes</div>
              <div className="hero-stat-label">Self-Delivery &amp; Partners</div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Product Category Section */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Shop by Category</h2>
              <p className="section-subtitle">
                Explore curated departments powered by independent Indian merchants.
              </p>
            </div>
            <Link to="/products" className="section-link">
              <span>View all products</span>
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid-categories">
            {CATEGORIES.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        </div>
      </section>

      {/* 8. Featured Local Vendor Shops */}
      <section className="section" style={{ backgroundColor: 'var(--lm-white)' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Featured Local Shops</h2>
              <p className="section-subtitle">
                Top-rated neighborhood storefronts with dedicated product catalogs.
              </p>
            </div>
            <Link to="/vendors" className="section-link">
              <span>Explore all {VENDORS.length} shops</span>
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid-vendors">
            {featuredVendors.map((vendor) => (
              <VendorCard key={vendor.id} vendor={vendor} />
            ))}
          </div>
        </div>
      </section>

      {/* 9. Trending Products (Curated Subset Only) */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Trending Across Neighborhoods</h2>
              <p className="section-subtitle">
                Handpicked bestsellers from verified local shops. Visit any shop for its full catalog.
              </p>
            </div>
            <Link to="/products" className="section-link">
              <span>Browse all {PRODUCTS.length} products</span>
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid-cards">
            {trendingProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 10. Special Offers & Promotional Banners */}
      <section className="section" style={{ paddingTop: '1rem' }}>
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.25rem',
            }}
          >
            <div
              style={{
                background: 'linear-gradient(135deg, #1d4ed8, #1e40af)',
                color: 'var(--lm-white)',
                borderRadius: 'var(--radius-xl)',
                padding: '2rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div>
                <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.18)', color: '#fff' }}>
                  <Tag size={13} /> Festive Savings
                </span>
                <h3 style={{ color: '#fff', fontSize: '1.45rem', marginTop: '0.75rem' }}>
                  Up to 25% Off Handloom &amp; Crafts
                </h3>
                <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.92rem', marginTop: '0.4rem' }}>
                  Support Jaipur, Lucknow, and Kutch artisans directly from their official shops.
                </p>
              </div>
              <div>
                <Link to="/category/fashion-apparel" className="btn btn-accent btn-sm">
                  Shop Handloom Deals
                </Link>
              </div>
            </div>

            <div
              style={{
                background: 'linear-gradient(135deg, #0f172a, #1e293b)',
                color: 'var(--lm-white)',
                borderRadius: 'var(--radius-xl)',
                padding: '2rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div>
                <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#fde68a' }}>
                  <Truck size={13} /> Flexible Fulfillment
                </span>
                <h3 style={{ color: '#fff', fontSize: '1.45rem', marginTop: '0.75rem' }}>
                  Fast Local Self-Delivery &amp; Partner Shipping
                </h3>
                <p style={{ color: 'rgba(255,255,255,0.82)', fontSize: '0.92rem', marginTop: '0.4rem' }}>
                  Same-day neighborhood dispatch from local kiranas, bakeries, and electronics hubs.
                </p>
              </div>
              <div>
                <Link to="/vendors" className="btn btn-outline btn-sm">
                  Find Shops Near You
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11. Why Shop With LOCAL MARKET */}
      <section className="section" style={{ backgroundColor: 'var(--lm-white)' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Why Shop with LOCAL MARKET?</h2>
              <p className="section-subtitle">
                Built for trust, transparency, and real neighborhood commerce.
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {[
              {
                icon: ShieldCheck,
                title: 'Verified Local Merchants',
                desc: 'Every vendor completes subscription verification and administrator approval before listing products.',
              },
              {
                icon: Store,
                title: 'Dedicated Shop Storefronts',
                desc: 'Each business owns an isolated storefront with authentic inventory and direct ratings.',
              },
              {
                icon: Truck,
                title: 'Dual Delivery Options',
                desc: 'Supports both vendor self-delivery for rapid local drop-off and tracked delivery partners.',
              },
              {
                icon: CheckCircle2,
                title: 'Secure Payment Choices',
                desc: 'Designed for Razorpay (UPI, Cards, Net Banking, Wallets) and Cash on Delivery.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  style={{
                    padding: '1.4rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--lm-slate-200)',
                    backgroundColor: 'var(--lm-slate-50)',
                  }}
                >
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--lm-blue-100)',
                      color: 'var(--lm-blue-700)',
                      display: 'grid',
                      placeItems: 'center',
                      marginBottom: '0.9rem',
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontSize: '1.02rem', fontWeight: 700 }}>{item.title}</h3>
                  <p style={{ fontSize: '0.88rem', color: 'var(--lm-slate-600)', marginTop: '0.4rem' }}>
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 12. Become a Vendor Promotional Section */}
      {profile?.role !== 'admin' && profile?.role !== 'vendor' && (
      <section className="section">
        <div className="container">
          <div
            style={{
              backgroundColor: 'var(--lm-blue-50)',
              border: '1px solid #bfdbfe',
              borderRadius: 'var(--radius-xl)',
              padding: '2.5rem 2rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '2rem',
            }}
          >
            <div style={{ maxWidth: '620px' }}>
              <span className="badge badge-amber">For Local Business Owners</span>
              <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
                Launch Your Online Shop for Just ₹999 / Year
              </h2>
              <p style={{ color: 'var(--lm-slate-600)', marginTop: '0.6rem', fontSize: '0.98rem' }}>
                Get a dedicated digital storefront, product &amp; inventory manager, coupon tools,
                analytics, and 12 months of marketplace visibility with zero hidden listing fees.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
              <Link to="/become-a-vendor" className="btn btn-primary btn-lg">
                <Store size={18} />
                <span>Start Selling Today</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* 13. Newsletter Subscription UI */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div
            style={{
              backgroundColor: 'var(--lm-white)',
              border: '1px solid var(--lm-slate-200)',
              borderRadius: 'var(--radius-xl)',
              padding: '2.25rem 2rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1.5rem',
            }}
          >
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                Stay Updated on New Local Shops &amp; Offers
              </h3>
              <p style={{ color: 'var(--lm-slate-500)', fontSize: '0.92rem', marginTop: '0.3rem' }}>
                Weekly highlights of newly onboarded neighborhood stores and seasonal coupons.
              </p>
            </div>
            <form
              onSubmit={handleNewsletterSubmit}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.6rem',
                flex: '1 1 320px',
                maxWidth: '460px',
              }}
            >
              <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
                <Mail
                  size={16}
                  color="var(--lm-slate-400)"
                  style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type="email"
                  required
                  placeholder="Enter your email address"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  aria-label="Newsletter email address"
                  style={{
                    width: '100%',
                    padding: '0.68rem 0.9rem 0.68rem 2.3rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--lm-slate-300)',
                    fontSize: '0.92rem',
                  }}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
};
