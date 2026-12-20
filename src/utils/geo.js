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
