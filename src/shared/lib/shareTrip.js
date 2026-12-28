/**
 * Share a trip by link. The whole trip (From, To, stops and local places) is written into the part of the
 * address after "#", so nothing is stored on a server, and browsers do not send that part to one.
 *   https://your-site/#trip=eyJ2Ijox…
 * A link can come from anyone, so everything read from it is checked before use.
 */
import { placeId } from './place.js';

const PREFIX = '#trip=';
const MAX_STOPS = 25; // the road API takes 27 points: From, 25 stops and To
const MAX_LOCAL = 20; // local places per row
const MAX_NAME = 120;
const MAX_LENGTH = 60_000; // longer than any trip this app can make within the limits above

const pack = (p) => [p.name, p.lat, p.lng];

/** Text → base64 that is safe in an address. Goes through UTF-8, so Hindi and other names work. */
function toBase64Url(text) {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code) {
  const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

/** The link for a trip. clock: { leave, stays }, with one stay for each stop, in their order. `base` is the address of the app. */
export function tripLink({ from, to, stops, endLocal, clock = null }, base = window.location.origin + window.location.pathname) {
  const data = {
    v: 1,
    f: pack(from),
    t: pack(to),
    s: stops.map((s) => [...pack(s), (s.local || []).map(pack)]),
    fl: endLocal.from.map(pack),
    tl: endLocal.to.map(pack),
    ...(clock && { c: [clock.leave, clock.stays] }),
  };
  return base + PREFIX + toBase64Url(JSON.stringify(data));
}

/** True when the address holds a trip, even a damaged one. */
export const hasTrip = (hash) => hash.startsWith(PREFIX);

function unpack(item) {
  const [name, lat, lng] = item;
  const ok =
    typeof name === 'string' && name.trim() && name.length <= MAX_NAME &&
    Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180;
  if (!ok) throw new Error('bad place');
  return { name, lat, lng };
}

const withId = (p) => ({ ...p, id: placeId(p) });

function unpackList(list, max) {
  if (!Array.isArray(list) || list.length > max) throw new Error('bad list');
  return list.map((item) => withId(unpack(item)));
}

/** The clock in a link. openClock in tripClock.js checks its values. Older links have none. */
function unpackClock(c, stops) {
  if (!Array.isArray(c) || typeof c[0] !== 'string' || !Array.isArray(c[1])) return null;
  return { leave: c[0], stays: Object.fromEntries(stops.map((s, i) => [s.id, c[1][i]])) };
}

/** Reads a trip from the address: { from, to, stops, endLocal, clock }, or null when it is missing or damaged. */
export function readTrip(hash) {
  if (!hasTrip(hash) || hash.length > MAX_LENGTH) return null;
  try {
    const d = JSON.parse(fromBase64Url(hash.slice(PREFIX.length)));
    if (d.v !== 1) return null;
    const stops = unpackList(d.s, MAX_STOPS).map((s, i) => ({ ...s, local: unpackList(d.s[i][3], MAX_LOCAL) }));
    if (new Set(stops.map((s) => s.id)).size !== stops.length) return null;
    return {
      from: unpack(d.f),
      to: unpack(d.t),
      stops,
      endLocal: { from: unpackList(d.fl, MAX_LOCAL), to: unpackList(d.tl, MAX_LOCAL) },
      clock: unpackClock(d.c, stops),
    };
  } catch {
    return null;
  }
}
