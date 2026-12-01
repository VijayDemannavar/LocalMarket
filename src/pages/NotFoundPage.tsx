import React from 'react';
import { EmptyState } from '../components/common/EmptyState';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="container section">
      <EmptyState
        title="Page Not Found (404)"
        description="The page you are looking for does not exist on LOCAL MARKET."
        actionLabel="Return to Homepage"
        actionTo="/"
      />
    </div>
  );
};
