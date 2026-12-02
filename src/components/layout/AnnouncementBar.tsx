import React from 'react';
import { Link } from 'react-router-dom';
import { Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const AnnouncementBar: React.FC = () => {
  const { profile } = useAuth();
  const hideVendorCta = profile?.role === 'admin' || profile?.role === 'vendor';

  return (
    <div className="announcement-bar">
      <div className="container announcement-inner">
        <span>
          Welcome to <strong>LOCAL MARKET</strong> — Supporting 25+ verified neighborhood shops across India.
        </span>
        {!hideVendorCta && (
          <Link to="/become-a-vendor" className="announcement-cta">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <Store size={13} />
              Sell on LOCAL MARKET for ₹999/year
            </span>
          </Link>
        )}
      </div>
    </div>
  );
};
