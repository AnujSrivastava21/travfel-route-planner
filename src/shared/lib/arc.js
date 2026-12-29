/** The curve of a flight on the map. */

const HEIGHT = 0.24; // how high the curve is, as a share of the distance

/** [lat, lng] ↔ the flat map that is 1 wide, with y growing to the south */
const flat = ([lat, lng]) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return [lng / 360 + 0.5, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
};
const round = ([x, y]) => [(Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI, (x - 0.5) * 360];

/**
 * A curve from a to b as [lat, lng] points, bent to the upper side of the map, like the path of a jump.
 * With height 0 it is the straight line below it: the way of the shadow.
 */
export function arcPoints(a, b, { height = HEIGHT, count = 72 } = {}) {
  const [[x1, y1], [x2, y2]] = [flat(a), flat(b)];
  const [dx, dy] = [x2 - x1, y2 - y1];
  const up = dx >= 0 ? 1 : -1; // so the curve goes up on the screen in both directions
  // The control point of the curve. The curve reaches half of its distance.
  const cx = (x1 + x2) / 2 + dy * up * height * 2;
  const cy = (y1 + y2) / 2 - dx * up * height * 2;
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return round([p * x1 + q * cx + r * x2, p * y1 + q * cy + r * y2]);
  });
}
