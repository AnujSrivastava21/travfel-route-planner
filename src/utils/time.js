/** Current time as 'HH:MM' (local time). */
export function nowHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Milliseconds until the next occurrence of an 'HH:MM' clock time.
 * A time within the last minute counts as "now" (0). Earlier times mean tomorrow.
 */
export function msUntilClock(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const now = new Date();
  const target = new Date(now);
  target.setHours(h, m, 0, 0);
  if (target.getTime() < now.getTime() - 60000) target.setDate(target.getDate() + 1);
  return Math.max(0, target.getTime() - now.getTime());
}
