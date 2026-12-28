import { useCallback, useEffect, useState } from 'react';

const SHOWN_MS = 4000;

/** A short message at the bottom of the screen that goes away by itself. Returns [toast, showToast(message, { saved })]. */
export function useToast() {
  const [toast, setToast] = useState(null); // { message, saved }

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((message, { saved = false } = {}) => setToast({ message, saved }), []);
  return [toast, showToast];
}
