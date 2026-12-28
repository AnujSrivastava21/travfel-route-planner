import { KEYS } from '../config/env.js';
import { json } from '../http/result.js';
import { coordKey, routeCache } from '../services/cache/index.js';
import { transitRoutes } from '../services/google/transitRoutes.js';
import { bucketDeparture } from '../utils/departure.js';
import { applyFilters } from '../utils/transitFilters.js';

/** GET /api/routes?from&to&fromLat&fromLng&toLat&toLng&departAt[&modes&maxChanges&sort] */
export async function transitController(p) {
  if (!KEYS.routes) return json(503, { error: 'GOOGLE_ROUTES_API_KEY is not set on the server' });
  const nums = ['fromLat', 'fromLng', 'toLat', 'toLng'].map((k) => Number(p.get(k)));
  if (!p.get('from') || !p.get('to') || nums.some((n) => Number.isNaN(n))) {
    return json(400, { error: 'Send from, to, fromLat, fromLng, toLat, toLng' });
  }
  try {
    const bucket = bucketDeparture(p.get('departAt'));
    const key = ['route', coordKey(nums[0], nums[1]), coordKey(nums[2], nums[3]), bucket].join('|');
    const { value, status } = await routeCache.wrap(key, () =>
      transitRoutes({
        origin: { lat: nums[0], lng: nums[1] },
        destination: { lat: nums[2], lng: nums[3] },
        departAt: bucket === 'now' ? null : bucket,
      })
    );
    return json(200, applyFilters(value, p), { 'X-Cache': status });
  } catch (err) {
    return json(502, { error: err.message });
  }
}
