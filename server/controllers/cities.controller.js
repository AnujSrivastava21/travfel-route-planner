import { KEYS } from '../config/env.js';
import { json } from '../http/result.js';
import { cityCache } from '../services/cache/index.js';
import { suggestCities } from '../services/google/places.js';

/** GET /api/cities?q=Agr  →  { cities: [{ id, name, state }] }: the cities to choose from while typing in From or To. */
export async function citiesController(p) {
  const q = p.get('q')?.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 60);
  if (!q) return json(400, { error: 'Send the first letters of a city in q' });
  if (!KEYS.places) return json(503, { error: 'PLACES_API_KEY is not set on the server' });
  try {
    const { value, status } = await cityCache.wrap(q, () => suggestCities(q));
    return json(200, { cities: value }, { 'X-Cache': status });
  } catch (err) {
    return json(502, { error: err.message });
  }
}
