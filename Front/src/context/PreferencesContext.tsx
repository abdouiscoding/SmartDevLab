import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';
export type Density = 'comfortable' | 'compact';
export type EquipmentView = 'grid' | 'list';

export interface Preferences {
  theme: ThemeMode;
  density: Density;
  equipmentView: EquipmentView;
}

const STORAGE_KEY = 'ser:preferences'; // keep in sync with the script in index.html
const DARK_QUERY = '(prefers-color-scheme: dark)';

const DEFAULTS: Preferences = {
  theme: 'light',
  density: 'comfortable',
  equipmentView: 'grid',
};

function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Preferences>) } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

interface PreferencesContextValue {
  prefs: Preferences;
  /** The theme actually on screen: "system" resolved to light or dark. */
  resolvedTheme: 'light' | 'dark';
  setPref: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  toggleTheme: () => void;
  resetPrefs: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(loadPreferences);
  const [systemDark, setSystemDark] = useState<boolean>(() => window.matchMedia(DARK_QUERY).matches);

  // Follow the operating system while the theme is set to "system".
  useEffect(() => {
    const media = window.matchMedia(DARK_QUERY);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    prefs.theme === 'system' ? (systemDark ? 'dark' : 'light') : prefs.theme;

  // The CSS reads these two attributes on <html>.
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.density = prefs.density;
  }, [resolvedTheme, prefs.density]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      /* storage unavailable, preferences just won't persist */
    }
  }, [prefs]);

  const setPref = useCallback(<K extends keyof Preferences>(key: K, value: Preferences[K]) => {
    setPrefs((current) => ({ ...current, [key]: value }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPrefs((current) => ({ ...current, theme: resolvedTheme === 'dark' ? 'light' : 'dark' }));
  }, [resolvedTheme]);

  const resetPrefs = useCallback(() => setPrefs(DEFAULTS), []);

  const value = useMemo<PreferencesContextValue>(
    () => ({ prefs, resolvedTheme, setPref, toggleTheme, resetPrefs }),
    [prefs, resolvedTheme, setPref, toggleTheme, resetPrefs],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside <PreferencesProvider>');
  return ctx;
}
