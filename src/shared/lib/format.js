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
