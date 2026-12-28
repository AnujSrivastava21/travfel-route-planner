import { haversineKm } from '../../shared/lib/geo.js';

/** Puts a new stop where it adds the least distance between from and to. */
export function insertStop(list, stop, from, to) {
  const pts = [from, ...list, to];
  let bestAt = 0;
  let bestExtra = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const extra = haversineKm(pts[i], stop) + haversineKm(stop, pts[i + 1]) - haversineKm(pts[i], pts[i + 1]);
    if (extra < bestExtra) {
      bestExtra = extra;
      bestAt = i;
    }
  }
  const next = [...list];
  next.splice(bestAt, 0, stop);
  return next;
}
