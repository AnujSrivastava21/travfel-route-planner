/** Which parts of a trip are driven in the dark, and when to leave to drive less in the dark. */
import { toMs, toText, tripTimes } from '../clock/tripClock.js';
import { isDark } from './sun.js';

const MINUTE = 60_000;
const STEPS = 300; // the road is looked at in about this many steps
const WORTH_IT = 30; // minutes: a tip has to save at least this much
const EARLIEST = 4 * 60 + 30; // the tips are from 4:30 AM…
const LATEST = 12 * 60; // …to noon

/**
 * path: the road as [lat, lng] points. line: its km (routeLine in alongRoute.js). times: when you are where, with the km
 * of the same line (onLine in tripClock.js).
 * Returns { minutes, parts: [{ fromKm, toKm, points }] }. The time of a stay does not count: only driving does.
 */
export function nightDrive(path, line, times) {
  const parts = [];
  let minutes = 0;
  let i = 0; // the last point of the path before the place we look at
  const kmAt = (n) => line.at[n] * line.scale;
  const placeAt = (km) => {
    while (i < path.length - 2 && kmAt(i + 1) < km) i += 1;
    const share = Math.min(1, Math.max(0, (km - kmAt(i)) / (kmAt(i + 1) - kmAt(i) || 1)));
    return [path[i][0] + share * (path[i + 1][0] - path[i][0]), path[i][1] + share * (path[i + 1][1] - path[i][1])];
  };

  for (let n = 1; n < times.length; n++) {
    const [a, b] = [times[n - 1], times[n]];
    const count = Math.max(1, Math.ceil((STEPS * (b.km - a.km)) / line.km));
    for (let k = 0; k < count; k++) {
      const fromKm = a.km + ((b.km - a.km) * k) / count;
      const toKm = a.km + ((b.km - a.km) * (k + 1)) / count;
      const start = placeAt(fromKm);
      const first = i;
      const end = placeAt(toKm);
      const when = a.leave + ((b.arrive - a.leave) * (k + 0.5)) / count;
      if (!isDark(when, (start[0] + end[0]) / 2, (start[1] + end[1]) / 2)) continue;
      minutes += (b.arrive - a.leave) / count / MINUTE;
      const between = path.slice(first + 1, i + 1);
      const last = parts[parts.length - 1];
      if (last && last.toKm === fromKm) {
        last.toKm = toKm;
        last.points.push(...between, end);
      } else parts.push({ fromKm, toKm, points: [start, ...between, end] });
    }
  }
  return { minutes: Math.round(minutes), parts };
}

/** The best time to leave on the same day, as '2026-12-29T06:30', or null when it would not help much. darkFor(times) → minutes. */
export function betterLeave({ clock, stops, road, now, dark, darkFor }) {
  let best = null;
  const day = clock.leave.slice(0, 10);
  for (let m = EARLIEST; m <= LATEST; m += 30) {
    const ms = toMs(`${day}T00:00`) + m * MINUTE;
    if (ms < now) continue;
    const leave = toText(ms);
    const minutes = darkFor(tripTimes({ ...clock, leave }, stops, road));
    // The least dark wins. When two are the same, the one closest to the time that is chosen now.
    const far = Math.abs(ms - toMs(clock.leave));
    if (!best || minutes < best.minutes || (minutes === best.minutes && far < best.far)) best = { leave, minutes, far };
  }
  return best && dark - best.minutes >= WORTH_IT ? best.leave : null;
}
