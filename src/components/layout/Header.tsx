import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Menu,
  X,
  Store,
  ShoppingBag,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { CATEGORIES } from '../../data/categories';

export const Header: React.FC = () => {
  const [query, setQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { totalItems, wishlistIds, openCart, showToast } = useCart();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      navigate('/products');
      return;
    }
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    setMobileMenuOpen(false);
  };

  return (
    <header className="site-header">
      <div className="container">
        <div className="header-main">
          <Link to="/" className="brand-logo" aria-label="LOCAL MARKET Home">
            <div className="brand-mark">
              <ShoppingBag size={21} />
            </div>
            <div className="brand-text-wrap">
              <span className="brand-name">LOCAL MARKET</span>
              <span className="brand-tagline">Neighborhood Marketplace</span>
            </div>
          </Link>

          <form
            className="header-search desktop-only"
            role="search"
            onSubmit={handleSearch}
            aria-label="Search products and local shops"
          >
            <input
              type="search"
              placeholder="Search products, local shops, or cities..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search query"
            />
            <button type="submit">
              <Search size={16} />
              <span>Search</span>
            </button>
          </form>

          <div className="header-actions">
            <button
              type="button"
              className="icon-action-btn"
              onClick={() =>
                showToast('Customer & Vendor login will connect to Supabase Auth in Stage 3.')
              }
              aria-label="Account"
            >
              <User size={20} />
              <span className="icon-action-label">Account</span>
            </button>

            <button
              type="button"
              className="icon-action-btn"
              onClick={() =>
                showToast(
                  wishlistIds.length > 0
                    ? `You have ${wishlistIds.length} saved item(s) in your wishlist.`
                    : 'Your wishlist is empty. Tap the heart icon on any product.'
                )
              }
              aria-label="Wishlist"
            >
              <Heart size={20} />
              <span className="icon-action-label">Wishlist</span>
              {wishlistIds.length > 0 && <span className="count-pill">{wishlistIds.length}</span>}
            </button>

            <button
              type="button"
              className="icon-action-btn"
              onClick={openCart}
              aria-label="Shopping Cart"
            >
              <ShoppingCart size={20} />
              <span className="icon-action-label">Cart</span>
              {totalItems > 0 && <span className="count-pill">{totalItems}</span>}
            </button>

            <button
              type="button"
              className="icon-action-btn mobile-menu-btn"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Search */}
        <div className="mobile-search-row">
          <form className="header-search" role="search" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Search products or local shops..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Mobile search query"
            />
            <button type="submit" aria-label="Search">
              <Search size={16} />
            </button>
          </form>
        </div>
      </div>

      <nav
        className={`header-nav ${mobileMenuOpen ? 'mobile-open' : ''}`}
        aria-label="Main Navigation"
      >
        <div className="container">
          <ul className="nav-list">
            <li>
              <NavLink
                to="/"
                end
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Home
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/vendors"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                All Shops
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/products"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                All Products
              </NavLink>
            </li>
            {CATEGORIES.slice(0, 5).map((cat) => (
              <li key={cat.id}>
                <NavLink
                  to={`/category/${cat.slug}`}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {cat.name.split('&')[0].trim()}
                </NavLink>
              </li>
            ))}
            <li>
              <NavLink
                to="/become-a-vendor"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
                style={{ color: 'var(--lm-orange-600)', fontWeight: 600 }}
              >
                <Store size={15} />
                Become a Vendor
              </NavLink>
            </li>
          </ul>
        </div>
      </nav>
    </header>
  );
};
