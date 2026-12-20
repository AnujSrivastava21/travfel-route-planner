/** Formats minutes as "16h 30m". */
export function fmtDur(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** Formats kilometres as "1,234 km". */
export function fmtKm(km) {
  return `${Math.round(km).toLocaleString('en-IN')} km`;
}

/**
 * Adds minutes to an 'HH:MM' clock time.
 * Returns 'HH:MM', with ' (+1)' appended when it rolls past midnight.
 */
export function clockAfter(hhmm, addMins) {
  const [h, m] = hhmm.split(':').map(Number);
  const total = h * 60 + m + addMins;
  const days = Math.floor(total / 1440);
  const mins = ((total % 1440) + 1440) % 1440;
  const time = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  return days ? `${time} (+${days})` : time;
}
