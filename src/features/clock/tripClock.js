/**
 * The clock of a trip: when you leave, how long you stay at each stop, and so when you are where.
 *   clock = { leave: '2026-12-29T06:00', stays: { [id of a stop]: minutes or 'night' } }
 * All times are India time. They are counted as if India were UTC, so the time zone of the device changes nothing.
 */
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
export const INDIA = 5.5 * HOUR; // ahead of UTC, all year

export const STAYS = [0, 15, 30, 60, 120, 240, 'night']; // minutes. 'night': you drive on the next morning
const LEAVE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const START = '06:00';
const SHORTEST_NIGHT = 5 * HOUR;

/** '2026-12-29T06:00' ↔ milliseconds */
export const toMs = (text) => Date.parse(`${text}:00Z`);
export const toText = (ms) => new Date(ms).toISOString().slice(0, 16);
export const nowInIndia = () => Date.now() + INDIA;

/** The next time it is `time` o'clock: today, or tomorrow when that has passed. */
function next(time, now) {
  const today = toMs(`${toText(now).slice(0, 10)}T${time}`);
  return toText(today > now ? today : today + DAY);
}

/**
 * The clock for a trip that is opened: a saved one, or a new one that starts at 6 in the morning.
 * A saved day that has passed becomes the next day, at the same time. Anything that is not a clock is left out.
 */
export function openClock(saved = null, now = nowInIndia()) {
  if (!saved || !LEAVE.test(saved.leave) || Number.isNaN(toMs(saved.leave))) return { leave: next(START, now), stays: {} };
  const day = (text) => text.slice(0, 10);
  const passed = day(saved.leave) < day(toText(now));
  const stays = Object.fromEntries(Object.entries(saved.stays || {}).filter(([, stay]) => STAYS.includes(stay)));
  return { leave: passed ? next(saved.leave.slice(11), now) : saved.leave, stays };
}

/** How long people usually stay, until the user chooses. */
const USUAL = { petrol: 15, food: 60, ev: 60, hotels: 'night' };
export const stayOf = (clock, stop) => clock.stays[stop.id] ?? USUAL[stop.kind] ?? 30;

/** When you drive on after a stay. After a night: at the same time of day as the trip began. */
function leaveAfter(arrive, stay, start) {
  if (stay !== 'night') return arrive + stay * MINUTE;
  let morning = arrive - (arrive % DAY) + (start % DAY);
  while (morning < arrive + SHORTEST_NIGHT) morning += DAY;
  return morning;
}

/**
 * When you reach and leave every place: [{ km, arrive, leave, stay }] for From, the stops and To.
 * Null while there is no road for exactly these stops.
 */
export function tripTimes(clock, stops, road) {
  if (road?.legs?.length !== stops.length + 1) return null;
  const start = toMs(clock.leave);
  const times = [{ km: 0, arrive: start, leave: start, stay: 0 }];
  road.legs.forEach((leg, i) => {
    const before = times[i];
    const arrive = before.leave + leg.duration * MINUTE;
    const stay = stops[i] ? stayOf(clock, stops[i]) : 0;
    times.push({ km: before.km + leg.distance, arrive, leave: leaveAfter(arrive, stay, start), stay });
  });
  return times;
}

/**
 * The same times, with the km of the trip line. The line is measured on the map and differs a little from the road,
 * and near a stop with a long stay a small difference in km would be hours. kms: one for From, each stop and To.
 */
export const onLine = (times, kms) => (times && kms?.length === times.length ? times.map((t, i) => ({ ...t, km: kms[i] })) : null);

/** When you pass a point of the road, given in km from From. */
export function timeAtKm(times, km) {
  const i = times.findIndex((t, n) => n > 0 && km <= t.km + 0.05);
  if (i < 0) return times[times.length - 1].arrive;
  const [a, b] = [times[i - 1], times[i]];
  const share = b.km > a.km ? Math.max(0, (km - a.km) / (b.km - a.km)) : 1;
  return a.leave + Math.min(1, share) * (b.arrive - a.leave);
}

/** "6:05 AM" */
export function clockText(ms) {
  const minutes = Math.round((ms % DAY) / MINUTE) % 1440;
  const h = Math.floor(minutes / 60);
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "Tue, 29 Dec", or only "Tue" */
export function dayText(ms, lang = 'en', short = false) {
  const parts = short ? { weekday: 'short' } : { weekday: 'short', day: 'numeric', month: 'short' };
  return new Intl.DateTimeFormat(`${lang}-IN-u-nu-latn`, { ...parts, timeZone: 'UTC' }).format(ms);
}

export const sameDay = (a, b) => Math.floor(a / DAY) === Math.floor(b / DAY);

/** The text of a stay: "30 min", "2 h". 0 and 'night' are words, so they come from the language files. */
export const stayText = (stay, t) => (stay === 'night' ? t('stayNight') : stay === 0 ? t('stayNone') : stay < 60 ? `${stay} min` : `${stay / 60} h`);
