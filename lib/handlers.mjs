/**
 * Request handlers shared by the local server (server/index.mjs) and the Vercel functions (api/*.js).
 * Each handler takes URLSearchParams and returns { status, body, headers }.
 */
import {
  KEYS, routes, roadRoute, alternativeRoutes, findPlace, findStation, findPlaces, findAlong, ALONG_KINDS, applyFilters, bucketDeparture, coordKey,
  routeCache, placeCache, stationCache, sightCache, alongCache,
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

/** GET /api/sights?q=saffron farm Pampore&max=5[&famous=1]: places from a text search. famous=1: most reviewed attractions first. */
export async function handleSights(p) {
  const q = p.get('q')?.trim();
  if (!q) return json(400, { error: 'Send a search in q' });
  if (!KEYS.places) return json(503, { error: 'PLACES_API_KEY is not set on the server' });
  const max = Math.min(Math.max(Number(p.get('max')) || 5, 1), 10);
  try {
    const famous = p.get('famous') === '1';
    const key = `${q.toLowerCase().replace(/\s+/g, ' ')}|${max}${famous ? '|famous' : ''}`;
    const { value, status } = await sightCache.wrap(key, () => findPlaces(q, max, famous));
    return json(200, { places: value }, { 'X-Cache': status });
  } catch (err) {
    return json(502, { error: err.message });
  }
}

/**
 * GET /api/road?points=lat,lng;lat,lng;…  First point = from, last = to, the ones between = stops in order.
 * With alternatives=1 (two points only): up to three routes to compare, as { routes: [...] }.
 */
export async function handleRoad(p) {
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

const MAX_LINE = 4000; // characters; the app sends about 1,000 for one part of a route

/** GET /api/along?kind=petrol|food|hotels|ev&line=<encoded polyline>: places near one part of a route. */
export async function handleAlong(p) {
  const kind = p.get('kind') || '';
  const line = p.get('line') || '';
  if (!Object.hasOwn(ALONG_KINDS, kind)) return json(400, { error: 'Send kind as petrol, food, hotels or ev' });
  // An encoded polyline only has the characters from ? to ~.
  if (!/^[?-~]+$/.test(line) || line.length > MAX_LINE) return json(400, { error: 'Send one part of a route in line' });
  if (!KEYS.places) return json(503, { error: 'PLACES_API_KEY is not set on the server' });
  try {
    const { value, status } = await alongCache.wrap(`${kind}|${line}`, () => findAlong(kind, line));
    return json(200, { places: value }, { 'X-Cache': status });
  } catch (err) {
    return json(502, { error: err.message });
  }
}

/** GET /api/stats: cache hit counts, for checking that caching works. */
export function handleStats() {
  return json(200, { routes: routeCache.stats(), places: placeCache.stats(), stations: stationCache.stats() });
}
