import { json } from '../http/result.js';
import { placeCache, routeCache, stationCache } from '../services/cache/index.js';

/** GET /api/stats: cache hit counts, for checking that caching works. */
export function statsController() {
  return json(200, { routes: routeCache.stats(), places: placeCache.stats(), stations: stationCache.stats() });
}
