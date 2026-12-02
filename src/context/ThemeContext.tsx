import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

export type ThemeMode = 'light' | 'dark';
export type AccentColor = 'blue' | 'purple' | 'green' | 'orange' | 'teal' | 'rose';

export const ACCENT_OPTIONS: { id: AccentColor; label: string; swatch: string }[] = [
  { id: 'blue', label: 'Blue', swatch: '#1d4ed8' },
  { id: 'purple', label: 'Purple', swatch: '#6d28d9' },
  { id: 'green', label: 'Green', swatch: '#15803d' },
  { id: 'orange', label: 'Orange', swatch: '#ea580c' },
  { id: 'teal', label: 'Teal', swatch: '#0f766e' },
  { id: 'rose', label: 'Rose', swatch: '#be123c' },
];

interface ThemePreferences {
  mode: ThemeMode;
  accent: AccentColor;
}

interface ThemeContextValue {
  mode: ThemeMode;
  accent: AccentColor;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  setAccent: (accent: AccentColor) => void;
}

const DEFAULT_PREFS: ThemePreferences = { mode: 'light', accent: 'blue' };
const GUEST_KEY = 'lm_theme_guest';

function readPrefs(key: string): ThemePreferences | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ThemePreferences>;
    const mode: ThemeMode = parsed.mode === 'dark' ? 'dark' : 'light';
    const accent: AccentColor = ACCENT_OPTIONS.some((a) => a.id === parsed.accent)
      ? (parsed.accent as AccentColor)
      : 'blue';
    return { mode, accent };
  } catch {
    return null;
  }
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const storageKey = user?.id ? `lm_theme_${user.id}` : GUEST_KEY;

  const [prefs, setPrefs] = useState<ThemePreferences>(() => {
    return readPrefs(GUEST_KEY) ?? DEFAULT_PREFS;
  });

  useEffect(() => {
    const saved = readPrefs(storageKey);
    if (saved) {
      setPrefs(saved);
    } else if (user?.id) {
      const guestPrefs = readPrefs(GUEST_KEY) ?? DEFAULT_PREFS;
      setPrefs(guestPrefs);
      try {
        localStorage.setItem(storageKey, JSON.stringify(guestPrefs));
      } catch {
        // ignore storage errors
      }
    } else {
      setPrefs(readPrefs(GUEST_KEY) ?? DEFAULT_PREFS);
    }
  }, [storageKey, user?.id]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', prefs.mode);
    root.setAttribute('data-accent', prefs.accent);
    try {
      localStorage.setItem(storageKey, JSON.stringify(prefs));
      if (!user?.id) {
        localStorage.setItem(GUEST_KEY, JSON.stringify(prefs));
      }
    } catch {
      // ignore storage errors
    }
  }, [prefs, storageKey, user?.id]);

  const setMode = (mode: ThemeMode) => setPrefs((prev) => ({ ...prev, mode }));
  const toggleMode = () => setPrefs((prev) => ({ ...prev, mode: prev.mode === 'light' ? 'dark' : 'light' }));
  const setAccent = (accent: AccentColor) => setPrefs((prev) => ({ ...prev, accent }));

  return (
    <ThemeContext.Provider value={{ mode: prefs.mode, accent: prefs.accent, setMode, toggleMode, setAccent }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
