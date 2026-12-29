/**
 * Geometry helpers for route lines and distances.
 */

/** Straight-line (great-circle) distance in km between two cities. */
export function haversineKm(a, b) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * The point of a line of [lat, lng] points (the route on the map) that is closest to a place.
 * Returns { offKm, index, t }: the distance to it, and where it is: the share t of the way from point index to the next.
 */
export function nearestOnPath(place, path) {
  const kmPerDeg = 111.2;
  const cos = Math.cos((place.lat * Math.PI) / 180);
  // Flat map around the place, in km, with the place at 0,0. Accurate enough at these distances.
  const flat = path.map(([lat, lng]) => [(lng - place.lng) * kmPerDeg * cos, (lat - place.lat) * kmPerDeg]);
  if (flat.length === 1) return { offKm: Math.hypot(...flat[0]), index: 0, t: 0 };
  let best = { offKm: Infinity, index: 0, t: 0 };
  for (let i = 1; i < flat.length; i++) {
    const [ax, ay] = flat[i - 1];
    const dx = flat[i][0] - ax;
    const dy = flat[i][1] - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / len2)) : 0; // closest point on this piece
    const offKm = Math.hypot(ax + t * dx, ay + t * dy);
    if (offKm < best.offKm) best = { offKm, index: i - 1, t };
  }
  return best;
}

/** Shortest distance in km from a place to the route on the map. */
export const distanceToPathKm = (place, path) => nearestOnPath(place, path).offKm;

/** Whether [lat, lng] is inside a border line: it is when a line from it to the edge of the map crosses the border an odd number of times. */
export function inRing([lat, lng], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]];
    if (a[0] > lat !== b[0] > lat && lng < ((b[1] - a[1]) * (lat - a[0])) / (b[0] - a[0]) + a[1]) inside = !inside;
  }
  return inside;
}
