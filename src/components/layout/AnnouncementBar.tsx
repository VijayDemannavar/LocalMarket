import React from 'react';
import { Link } from 'react-router-dom';
import { Store } from 'lucide-react';

export const AnnouncementBar: React.FC = () => {
  return (
    <div className="announcement-bar">
      <div className="container announcement-inner">
        <span>
          Welcome to <strong>LOCAL MARKET</strong> — Supporting 25+ verified neighborhood shops across India.
        </span>
        <Link to="/become-a-vendor" className="announcement-cta">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <Store size={13} />
            Sell on LOCAL MARKET for ₹999/year
          </span>
        </Link>
      </div>
    </div>
  );
};
