import React from 'react';
import { AlertTriangle } from 'lucide-react';

export const SupabaseNotice: React.FC = () => {
  return (
    <div
      role="alert"
      style={{
        backgroundColor: '#fffbeb',
        border: '1px solid #fcd34d',
        borderRadius: 'var(--radius-lg)',
        padding: '1rem 1.15rem',
        marginBottom: '1.25rem',
        display: 'flex',
        gap: '0.75rem',
        alignItems: 'flex-start',
        color: '#92400e',
        fontSize: '0.88rem',
      }}
    >
      <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
      <div>
        <strong style={{ display: 'block', marginBottom: '0.25rem' }}>
          Supabase Environment Not Configured
        </strong>
        <p>
          Real authentication is disabled because <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> are not set. Copy <code>.env.example</code> to{' '}
          <code>.env.local</code>, add your Supabase project keys, run the SQL migration in{' '}
          <code>supabase/migrations/</code>, and restart Vite.
        </p>
      </div>
    </div>
  );
};
