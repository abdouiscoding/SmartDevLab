import { Moon, Sun } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';

/** Quick light/dark switch. The full choice (including "system") lives in Settings. */
export default function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button type="button" className="btn btn-ghost btn-icon" onClick={toggleTheme} aria-label={label} title={label}>
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
