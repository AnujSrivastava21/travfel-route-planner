import { KEYS } from '../config/env.js';
import { json } from '../http/result.js';
import { placeCache } from '../services/cache/index.js';
import { findPlace } from '../services/google/geocoding.js';

/** GET /api/places?q=Delhi[&id=ChIJ…]: the position of a place. id is Google's id of it, from /api/cities; it is exact where a name is not. */
export async function placesController(p) {
  const q = p.get('q')?.trim();
  if (!q) return json(400, { error: 'Send a place name in q' });
  const id = p.get('id') || '';
  if (id && !/^[\w-]{10,300}$/.test(id)) return json(400, { error: 'This is not a place id' });
  if (!KEYS.geocode) return json(503, { error: 'GOOGLE_MAPS_API_KEY is not set on the server' });
  try {
    // "Delhi" and "  delhi " share one entry.
    const { value, status } = await placeCache.wrap(id || q.toLowerCase().replace(/\s+/g, ' '), () => findPlace(q, id));
    return json(200, value, { 'X-Cache': status });
  } catch (err) {
    return json(err.status === 404 ? 404 : 502, { error: err.message });
  }
}
