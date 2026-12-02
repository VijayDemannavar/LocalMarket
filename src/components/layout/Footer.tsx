import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Mail, Phone, MapPin } from 'lucide-react';
import { CATEGORIES } from '../../data/categories';
import { useAuth } from '../../context/AuthContext';

export const Footer: React.FC = () => {
  const { profile } = useAuth();
  const hideVendorCta = profile?.role === 'admin' || profile?.role === 'vendor';
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.9rem' }}>
              <div className="brand-mark">
                <ShoppingBag size={20} />
              </div>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.15rem', color: 'var(--lm-white)' }}>
                LOCAL MARKET
              </span>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--lm-slate-400)', maxWidth: '34ch' }}>
              Empowering neighborhood businesses across India with dedicated online storefronts,
              transparent ₹999/year subscriptions, and trusted local delivery.
            </p>
          </div>

          <div>
            <h3 className="footer-heading">Marketplace</h3>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/vendors">Browse All Shops</Link></li>
              <li><Link to="/products">Explore All Products</Link></li>
              {!hideVendorCta && (
                <li><Link to="/become-a-vendor">Become a Vendor (₹999/yr)</Link></li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="footer-heading">Popular Categories</h3>
            <ul className="footer-links">
              {CATEGORIES.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <Link to={`/category/${cat.slug}`}>{cat.name}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="footer-heading">Contact &amp; Support</h3>
            <ul className="footer-links">
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Mail size={15} />
                <span>support@localmarket.in</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Phone size={15} />
                <span>+91 80 4123 9900</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <MapPin size={15} />
                <span>Bengaluru, Karnataka, India</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} LOCAL MARKET. All rights reserved.</span>
          <span>Stage 2 Frontend Foundation • Curated Sample Marketplace Data</span>
        </div>
      </div>
    </footer>
  );
};
