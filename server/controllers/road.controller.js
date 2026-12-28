import { KEYS } from '../config/env.js';
import { json } from '../http/result.js';
import { coordKey, routeCache } from '../services/cache/index.js';
import { alternativeRoutes, roadRoute } from '../services/google/drivingRoutes.js';

/**
 * GET /api/road?points=lat,lng;lat,lng;…  First point = from, last = to, the ones between = stops in order.
 * With alternatives=1 (two points only): up to three routes to compare, as { routes: [...] }.
 */
export async function roadController(p) {
  if (!KEYS.routes) return json(503, { error: 'GOOGLE_ROUTES_API_KEY is not set on the server' });
  const pairs = (p.get('points') || '').split(';').filter(Boolean).map((s) => s.split(',').map(Number));
  const valid =
    pairs.length >= 2 && pairs.length <= 27 && pairs.every(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));
  if (!valid) return json(400, { error: 'Send points as lat,lng;lat,lng (2 to 27 points)' });
  const points = pairs.map(([lat, lng]) => ({ lat, lng }));
  const alternatives = p.get('alternatives') === '1';
  if (alternatives && points.length !== 2) return json(400, { error: 'Compare needs exactly two points' });
  try {
    const kind = alternatives ? 'alt' : 'road';
    const key = [kind, ...points.map((q) => coordKey(q.lat, q.lng))].join('|');
    const work = alternatives
      ? () => alternativeRoutes(points[0], points[1]).then((list) => ({ routes: list }))
      : () => roadRoute(points);
    const { value, status } = await routeCache.wrap(key, work);
    return json(200, value || {}, { 'X-Cache': status });
  } catch (err) {
    return json(502, { error: err.message });
  }
}
