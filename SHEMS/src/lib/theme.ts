import { useState } from 'react';

const KEY = 'shems_theme';
type Theme = 'light' | 'dark';

/** index.html applies the saved theme before first paint; this keeps it in step afterwards. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // The choice still applies until the page closes.
    }
    setTheme(next);
  };
  return [theme, toggle];
}
