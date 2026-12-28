import { haversineKm, nearestOnPath } from '@/shared/lib/geo.js';
import { encodePolyline } from '@/shared/lib/polyline.js';
import { TOWNS } from '@/data/towns.js';

// One search per this much road. Google bunches its answers near cities, so longer parts leave big gaps:
// Prayagraj to Jhansi (420 km) had a gap of 129 km without petrol pumps with 150 km parts, and 42 km with 75 km parts.
const PART_KM = 75;
const MAX_PARTS = 6; // each part is one paid search, so a long trip gets longer parts instead of more of them
const POINTS_PER_PART = 150; // enough detail for the search, and short enough for a web address
const MAX_OFF_KM = 5; // places further from the road than this are left out

/** Distance from the start to every point of the path, in km. */
function distances(path) {
  const out = [0];
  for (let i = 1; i < path.length; i++) {
    out.push(out[i - 1] + haversineKm({ lat: path[i - 1][0], lng: path[i - 1][1] }, { lat: path[i][0], lng: path[i][1] }));
  }
  return out;
}

/** Cuts a route into parts for searching. Returns one encoded line per part. */
export function routeParts(path) {
  if (path.length < 2) return [];
  const at = distances(path);
  const total = at[at.length - 1];
  const count = Math.min(MAX_PARTS, Math.max(1, Math.ceil(total / PART_KM)));
  const partKm = total / count;
  const stepKm = partKm / POINTS_PER_PART;
  const parts = [];
  let part = [path[0]];
  let lastKm = 0;
  for (let i = 1; i < path.length; i++) {
    const isEnd = i === path.length - 1;
    const endsPart = !isEnd && parts.length < count - 1 && at[i] >= partKm * (parts.length + 1);
    if (isEnd || endsPart || at[i] - lastKm >= stepKm) {
      part.push(path[i]);
      lastKm = at[i];
    }
    if (endsPart) {
      parts.push(part);
      part = [path[i]]; // the next part starts where this one ended
    }
  }
  parts.push(part);
  return parts.filter((p) => p.length > 1).map(encodePolyline);
}

const SNAP_KM = 15; // how far from its expected position on the road a stop is looked for

/**
 * Where the points of a trip are along its road: [{ name, atKm }]. points are From, the stops and To.
 */
function pointMarks(points, legs, path, at, scale) {
  let expected = 0;
  return points
    .map((p, i) => {
      if (i > 0) expected += legs[i - 1].distance;
      if (i === 0 || i === points.length - 1) return { ...p, atKm: i === 0 ? 0 : at[at.length - 1] * scale };
      // The point of the road closest to the stop, near where Google says the stop comes.
      let best = { off: Infinity, atKm: expected };
      for (let k = 0; k < path.length; k++) {
        if (Math.abs(at[k] * scale - expected) > SNAP_KM) continue;
        const off = haversineKm(p, { lat: path[k][0], lng: path[k][1] });
        if (off < best.off) best = { off, atKm: at[k] * scale };
      }
      return { ...p, atKm: best.atKm };
    });
}

const TOWN_OFF_KM = 15; // a road passes a town when it comes this close to its centre
const TOWN_GAP_KM = 20; // a town this close to a city of the trip, adds nothing

/**
 * The road as a line with distances: the cities of the trip (marks) and the towns it passes in between,
 * each { name, atKm }, the km of From, every stop and To (pointKms), the petrol pumps and other places added as stops (added), and the length in km. Null while there is no road.
 */
export function routeLine(path, road) {
  if (path.length < 2 || !road?.points || road.legs?.length !== road.points.length - 1) return null;
  const at = distances(path);
  const drawn = at[at.length - 1];
  const scale = road.distance && drawn ? road.distance / drawn : 1;
  const all = pointMarks(road.points, road.legs, path, at, scale);
  // Petrol pumps and other places added from the list (poi) are no cities: "5 km after IndianOil" helps nobody.
  const marks = all.filter((p) => !p.poi);
  const added = all.filter((p) => p.poi);
  const lats = path.map((p) => p[0]);
  const lngs = path.map((p) => p[1]);
  const reach = 0.15; // about 15 km, to skip the towns that are nowhere near
  const south = lats.reduce((x, y) => Math.min(x, y)) - reach;
  const north = lats.reduce((x, y) => Math.max(x, y)) + reach;
  const west = lngs.reduce((x, y) => Math.min(x, y)) - reach;
  const east = lngs.reduce((x, y) => Math.max(x, y)) + reach;
  const towns = TOWNS.filter(([, lat, lng]) => lat > south && lat < north && lng > west && lng < east)
    .map(([name, lat, lng]) => {
      const { offKm, index, t } = nearestOnPath({ lat, lng }, path);
      return { name, lat, lng, offKm, atKm: (at[index] + t * (at[index + 1] - at[index])) * scale };
    })
    .filter((x) => x.offKm <= TOWN_OFF_KM && marks.every((m) => Math.abs(m.atKm - x.atKm) >= TOWN_GAP_KM))
    .sort((x, y) => x.atKm - y.atKm);
  return { at, scale, marks, added, towns, km: drawn * scale, pointKms: all.map((p) => p.atKm) };
}

/**
 * Keeps the places close to the route, in driving order, each once. For each place it adds:
 *   offKm   : straight distance from the road
 *   ref     : the city of the trip, or the town on the way, nearest to it by road
 *   refKm   : road distance from that city, negative before it and positive after it
 *   section : which section of the trip it is in (0 is From → the first city)
 * Returns { items, sections } with the sections named "Prayagraj → Banda".
 * The line on the map is a little shorter than the road, so distances are scaled to the length Google gives.
 */
export function placesAlong(places, path, road) {
  const line = routeLine(path, road);
  if (!line) return { items: [], sections: [] };
  const { at, scale, marks } = line;
  const refs = [...marks, ...line.towns];
  const seen = new Set();
  const items = places
    .filter((p) => {
      const id = `${p.name}|${p.lat}|${p.lng}`;
      if (p.lat == null || p.lng == null || seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .map((p) => {
      const { offKm, index, t } = nearestOnPath(p, path);
      const atKm = (at[index] + t * (at[index + 1] - at[index])) * scale;
      const ref = refs.reduce((a, b) => (Math.abs(atKm - b.atKm) < Math.abs(atKm - a.atKm) ? b : a));
      const passed = marks.filter((m) => m.atKm <= atKm).length;
      return { ...p, offKm, atKm, ref: ref.name, refKm: atKm - ref.atKm, section: Math.min(Math.max(passed - 1, 0), marks.length - 2) };
    })
    .filter((p) => p.offKm <= MAX_OFF_KM)
    .sort((a, b) => a.atKm - b.atKm);
  return { items, sections: marks.slice(1).map((m, i) => `${marks[i].name} → ${m.name}`) };
}
