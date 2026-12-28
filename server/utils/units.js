/** Google's units → the units of the app. */

/** Routes API durations look like "1234s". Returns seconds. */
const secs = (s) => Number(String(s || '0').replace('s', '')) || 0;
export const mins = (s) => Math.round(secs(s) / 60);
export const km = (meters) => Math.round((meters || 0) / 100) / 10;
