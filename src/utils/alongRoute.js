import { haversineKm, nearestOnPath } from './geo.js';
import { encodePolyline } from './polyline.js';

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
 * Where the cities of a trip are along its road: [{ name, atKm }]. points are From, the stops and To.
 * Petrol pumps and other places added from the list (poi) are left out: "5 km after IndianOil" helps nobody.
 */
function cityMarks(points, legs, path, at, scale) {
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
    })
    .filter((p) => !p.poi);
}

/**
 * Keeps the places close to the route, in driving order, each once. For each place it adds:
 *   offKm   : straight distance from the road
 *   ref     : the city of the trip nearest to it by road
 *   refKm   : road distance from that city, negative before it and positive after it
 *   section : which section of the trip it is in (0 is From → the first city)
 * Returns { items, sections } with the sections named "Prayagraj → Banda".
 * The line on the map is a little shorter than the road, so distances are scaled to the length Google gives.
 */
export function placesAlong(places, path, road) {
  if (path.length < 2 || !road.points || road.legs?.length !== road.points.length - 1) return { items: [], sections: [] };
  const at = distances(path);
  const scale = road.distance && at[at.length - 1] ? road.distance / at[at.length - 1] : 1;
  const marks = cityMarks(road.points, road.legs, path, at, scale);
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
      const ref = marks.reduce((a, b) => (Math.abs(atKm - b.atKm) < Math.abs(atKm - a.atKm) ? b : a));
      const passed = marks.filter((m) => m.atKm <= atKm).length;
      return { ...p, offKm, atKm, ref: ref.name, refKm: atKm - ref.atKm, section: Math.min(Math.max(passed - 1, 0), marks.length - 2) };
    })
    .filter((p) => p.offKm <= MAX_OFF_KM)
    .sort((a, b) => a.atKm - b.atKm);
  return { items, sections: marks.slice(1).map((m, i) => `${marks[i].name} → ${m.name}`) };
}
