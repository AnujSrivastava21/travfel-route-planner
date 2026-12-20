/**
 * Request handlers shared by the local server (server/index.mjs) and the Vercel functions (api/*.js).
 * Each handler takes URLSearchParams and returns { status, body, headers }.
 */
import {
  KEYS, routes, findPlace, findStation, applyFilters, bucketDeparture, coordKey,
  routeCache, placeCache, stationCache,
} from './google.mjs';

const json = (status, body, headers = {}) => ({ status, body, headers });

/** GET /api/routes?from&to&fromLat&fromLng&toLat&toLng&departAt[&modes&maxChanges&sort] */
export async function handleRoutes(p) {
  if (!KEYS.routes) return json(503, { error: 'GOOGLE_ROUTES_API_KEY is not set on the server' });
  const nums = ['fromLat', 'fromLng', 'toLat', 'toLng'].map((k) => Number(p.get(k)));
  if (!p.get('from') || !p.get('to') || nums.some((n) => Number.isNaN(n))) {
    return json(400, { error: 'Send from, to, fromLat, fromLng, toLat, toLng' });
  }
  try {
    const bucket = bucketDeparture(p.get('departAt'));
    const key = ['route', coordKey(nums[0], nums[1]), coordKey(nums[2], nums[3]), bucket].join('|');
    const { value, status } = await routeCache.wrap(key, () =>
      routes({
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

/** GET /api/places?q=Delhi */
export async function handlePlaces(p) {
  const q = p.get('q')?.trim();
  if (!q) return json(400, { error: 'Send a place name in q' });
  if (!KEYS.geocode) return json(503, { error: 'GOOGLE_MAPS_API_KEY is not set on the server' });
  try {
    // "Delhi" and "  delhi " share one entry.
    const { value, status } = await placeCache.wrap(q.toLowerCase().replace(/\s+/g, ' '), () => findPlace(q));
    return json(200, value, { 'X-Cache': status });
  } catch (err) {
    return json(err.status === 404 ? 404 : 502, { error: err.message });
  }
}

/** GET /api/stations?city=Gaya&kind=train|bus */
export async function handleStations(p) {
  const city = p.get('city')?.trim();
  const kind = p.get('kind') === 'bus' ? 'bus stand' : 'railway station';
  if (!city) return json(400, { error: 'Send a city name in city' });
  if (!KEYS.places) return json(503, { error: 'PLACES_API_KEY is not set on the server' });
  try {
    const { value, status } = await stationCache.wrap(`${city.toLowerCase()}|${kind}`, () => findStation(city, kind));
    return json(200, value, { 'X-Cache': status });
  } catch (err) {
    return json(err.status === 404 ? 404 : 502, { error: err.message });
  }
}

/** GET /api/stats: cache hit counts, for checking that caching works. */
export function handleStats() {
  return json(200, { routes: routeCache.stats(), places: placeCache.stats(), stations: stationCache.stats() });
}
