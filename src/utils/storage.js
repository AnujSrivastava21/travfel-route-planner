/**
 * Small wrappers around localStorage so saved trips and cached results survive a reload
 * and can be shown without a network connection. Failures (private mode, full storage)
 * are ignored so the app keeps working.
 */
export function load(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: nothing to do */
  }
}
