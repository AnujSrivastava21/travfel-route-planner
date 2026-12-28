/**
 * Geometry helpers for route lines and distances.
 */

/**
 * Returns an array of [lat, lng] points along a quadratic Bezier curve
 * from a to b. `bow` controls how far the curve bulges sideways
 * (0 = straight line, ~0.3 = clear arc).
 */
export function curvedPath(a, b, bow = 0.15, steps = 60) {
  const midLat = (a.lat + b.lat) / 2;
  const midLng = (a.lng + b.lng) / 2;
  const dLat = b.lat - a.lat;
  const dLng = b.lng - a.lng;

  // Control point = midpoint pushed sideways (perpendicular to the line).
  const ctrlLat = midLat - dLng * bow;
  const ctrlLng = midLng + dLat * bow;

  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lat = (1 - t) ** 2 * a.lat + 2 * (1 - t) * t * ctrlLat + t ** 2 * b.lat;
    const lng = (1 - t) ** 2 * a.lng + 2 * (1 - t) * t * ctrlLng + t ** 2 * b.lng;
    points.push([lat, lng]);
  }
  return points;
}

/** Compass-style angle (degrees) from point p to point q in screen space. */
export function screenAngle(p, q) {
  return (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
}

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
