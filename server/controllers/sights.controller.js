import { KEYS } from '../config/env.js';
import { json } from '../http/result.js';
import { sightCache } from '../services/cache/index.js';
import { findPlaces } from '../services/google/places.js';

/** GET /api/sights?q=saffron farm Pampore&max=5[&famous=1]: places from a text search. famous=1: most reviewed attractions first. */
export async function sightsController(p) {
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
