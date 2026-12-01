import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AnnouncementBar } from './AnnouncementBar';
import { Header } from './Header';
import { Footer } from './Footer';
import { CartDrawer } from '../common/CartDrawer';
import { useCart } from '../../context/CartContext';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toastMessage } = useCart();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AnnouncementBar />
      <Header />
      <main style={{ flex: 1 }}>{children}</main>
      <Footer />
      <CartDrawer />
      {toastMessage && (
        <div className="toast-banner" role="status" aria-live="polite">
          <CheckCircle2 size={18} color="#34d399" style={{ flexShrink: 0 }} />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
