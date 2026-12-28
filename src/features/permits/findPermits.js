import { PERMITS } from '../../data/permits.js';
import { haversineKm } from '../../shared/lib/geo.js';

const MIN_KM = 3; // a road may touch a border, and the borders here are not exact to the metre

/** Whether [lat, lng] is inside a border line: it is when a line from it to the edge of the map crosses the border an odd number of times. */
function inRing([lat, lng], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]];
    if (a[0] > lat !== b[0] > lat && lng < ((b[1] - a[1]) * (lat - a[0])) / (b[0] - a[0]) + a[1]) inside = !inside;
  }
  return inside;
}

const boxes = new WeakMap(); // the box around each border, so most points need no closer look
function boxOf(area) {
  if (!boxes.has(area)) {
    const [lats, lngs] = [0, 1].map((k) => area.rings.flatMap((ring) => ring.map((p) => p[k])));
    boxes.set(area, [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)]);
  }
  return boxes.get(area);
}

export function isInside(point, area) {
  const [south, north, west, east] = boxOf(area);
  if (point[0] < south || point[0] > north || point[1] < west || point[1] > east) return false;
  return area.rings.some((ring) => inRing(point, ring));
}

/**
 * The permits for a trip, in the order in which the road comes to the states.
 *   path   : the road as [lat, lng] points
 *   points : From, the stops and To. One of these in a state is enough, however short the road there is
 *   areas  : permitAreas.json
 * Returns [{ ...an entry of PERMITS, area }].
 */
export function findPermits(path, points, areas) {
  const found = [];
  for (const permit of PERMITS) {
    const area = areas[permit.state];
    let km = 0;
    let first = null;
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]];
      if (!isInside([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], area)) continue;
      first ??= i;
      km += haversineKm({ lat: a[0], lng: a[1] }, { lat: b[0], lng: b[1] });
    }
    const visits = points.some((p) => isInside([p.lat, p.lng], area));
    if (visits || km >= MIN_KM) found.push({ ...permit, area, first: first ?? path.length });
  }
  return found.sort((a, b) => a.first - b.first);
}
