/** Departure times of transit routes, in India time. */
const TIME_ZONE = 'Asia/Kolkata';

/**
 * Departure times are grouped into 15-minute buckets, so 11:02 and 11:09 share one cache entry.
 * The bucket start (11:00) is what Google is asked for. "now" means the current time.
 */
export function bucketDeparture(hhmm) {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return 'now';
  const [h, m] = hhmm.split(':').map(Number);
  const minutes = Math.floor((h * 60 + m) / 15) * 15;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** RFC 3339 time → 'HH:MM' in India time. */
export function hhmm(iso) {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TIME_ZONE }).format(new Date(iso));
}

/**
 * Departure time for the request, as RFC 3339 UTC.
 * 'HH:MM' means the next future occurrence in India time. No time means "now".
 */
export function departureIso(hhmmText) {
  const now = new Date();
  if (!hhmmText || !/^\d{2}:\d{2}$/.test(hhmmText)) return new Date(now.getTime() + 60000).toISOString();
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now); // YYYY-MM-DD
  let t = new Date(`${today}T${hhmmText}:00+05:30`);
  if (t.getTime() < now.getTime() + 60000) t = new Date(t.getTime() + 86400000);
  return t.toISOString();
}
