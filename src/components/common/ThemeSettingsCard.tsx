import React from 'react';
import { Sun, Moon, Palette, Check } from 'lucide-react';
import { ACCENT_OPTIONS, useTheme } from '../../context/ThemeContext';

export const ThemeSettingsCard: React.FC = () => {
  const { mode, accent, setMode, setAccent } = useTheme();

  return (
    <div
      className="card"
      style={{
        padding: '1.25rem',
        marginTop: '1.25rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
        <Palette size={18} color="var(--lm-blue-700)" />
        <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--lm-blue-900)' }}>
          Appearance &amp; Theme
        </h3>
      </div>
      <p style={{ margin: '0 0 1rem', fontSize: '0.88rem', color: 'var(--lm-slate-500)' }}>
        Choose Light or Dark mode and customize your preferred accent color.
      </p>

      <div style={{ marginBottom: '1rem' }}>
        <span style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.45rem', color: 'var(--lm-slate-700)' }}>
          Mode
        </span>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'light' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setMode('light')}
          >
            <Sun size={15} />
            Light Mode
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'dark' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setMode('dark')}
          >
            <Moon size={15} />
            Dark Mode
          </button>
        </div>
      </div>

      <div>
        <span style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.45rem', color: 'var(--lm-slate-700)' }}>
          Accent Color
        </span>
        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          {ACCENT_OPTIONS.map((opt) => {
            const selected = accent === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAccent(opt.id)}
                aria-pressed={selected}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-md)',
                  border: selected ? `2px solid ${opt.swatch}` : '1px solid var(--lm-slate-200)',
                  background: 'var(--lm-white)',
                  color: 'var(--lm-slate-700)',
                  fontWeight: selected ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    width: '14px',
                    height: '14px',
                    borderRadius: '999px',
                    backgroundColor: opt.swatch,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                  }}
                >
                  {selected && <Check size={10} />}
                </span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
