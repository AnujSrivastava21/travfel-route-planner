/** What the trip strip shows, for a strip of a given width in px. Positions are shares of the trip, from 0 to 1. */

import { BIG_TOWNS } from '../data/towns.js';

const NAME_GAP = 82; // px between two names, so they do not run into each other
const ICON = 28; // px, a place without its name
const GAP = 5; // px between two places

/** The names under the line: From, To, the stops, then as many towns on the way as fit. */
export function stripTowns(line, width) {
  const last = line.marks.length - 1;
  const px = (km) => (km / line.km) * width;
  const shown = line.marks.filter((_, i) => i === 0 || i === last).map((m) => ({ ...m, named: true }));
  const fits = (x) => shown.every((s) => !s.named || Math.abs(px(s.atKm) - px(x.atKm)) >= NAME_GAP);
  // A stop always gets its dot, and its name when there is room.
  line.marks.slice(1, last).forEach((m) => shown.push({ ...m, stop: true, named: fits(m) }));
  // The towns nearest to an even spread along the road come first, and a well-known one wins from a small one close by.
  const slots = Math.floor(width / 110);
  const miss = (x, want) => Math.abs(x.atKm - want) - (BIG_TOWNS.has(x.name) ? line.km / slots / 2 : 0);
  for (let i = 1; i < slots; i++) {
    const want = (line.km * i) / slots;
    const near = line.towns.filter((x) => fits(x) && !shown.includes(x)).sort((a, b) => miss(a, want) - miss(b, want))[0];
    if (near && Math.abs(near.atKm - want) < line.km / slots) shown.push({ ...near, named: true });
  }
  return shown.map((s) => ({ ...s, at: Math.min(1, Math.max(0, s.atKm / line.km)) })).sort((a, b) => a.atKm - b.atKm);
}

/**
 * The places over the line: the petrol pumps, food, hotels or chargers that were added to the trip, and the one the
 * user is looking at (focus, with its atKm). Nothing else, so the line stays easy to read.
 * A label with a name also has a cross, which is counted in its width.
 * Each gets its label's place in px: { x: where its pointer stands, left, wide }. The chosen place always shows its
 * name, the others when there is room for it. Labels never cover each other: close ones move aside a little.
 */
export function stripPlaces(line, width, focus = null) {
  if (!width) return []; // the trip card is not in view
  const same = (a, b) => a.name === b.name && a.lat === b.lat && a.lng === b.lng;
  const wideOf = (p) => Math.min(width < 340 ? 190 : 222, 98 + 7.4 * p.name.length + 7.4 * String(Math.round(p.atKm)).length);
  const spot = (p, wide) => ({ wide, left: (p.x / width) * (width - wide) }); // stays within the ends of the line
  const list = line.added.filter((p) => !focus || !same(p, focus));
  if (focus) list.push({ ...focus, on: true });
  const out = list
    .map((p) => ({ ...p, x: Math.min(1, Math.max(0, p.atKm / line.km)) * width }))
    .map((p) => ({ ...p, named: Boolean(p.on), ...spot(p, p.on ? wideOf(p) : ICON) }))
    .sort((a, b) => a.x - b.x);
  for (const p of out) {
    if (p.named) continue;
    const named = spot(p, wideOf(p));
    if (out.every((q) => q === p || q.left >= named.left + named.wide + GAP || q.left + q.wide + GAP <= named.left)) Object.assign(p, named, { named: true });
  }
  for (let i = 1; i < out.length; i++) out[i].left = Math.max(out[i].left, out[i - 1].left + out[i - 1].wide + GAP);
  for (let i = out.length - 1, end = width; i >= 0; end = out[i].left - GAP, i--) out[i].left = Math.min(out[i].left, end - out[i].wide);
  return out;
}
