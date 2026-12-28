import { useState } from 'react';
import { STORAGE } from '@/config/storageKeys.js';
import { load, save } from '@/shared/lib/storage.js';

/**
 * 'light' or 'dark': what the user chose, else what the device prefers. The App puts it on its root element as
 * data-theme, and the files in styles/themes/ give the colours. Returns [theme, toggleTheme].
 */
export function useTheme() {
  const [theme, setTheme] = useState(() =>
    load(STORAGE.theme, window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  );

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    save(STORAGE.theme, next);
  }

  return [theme, toggleTheme];
}
