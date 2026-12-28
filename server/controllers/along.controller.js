import { KEYS } from '../config/env.js';
import { json } from '../http/result.js';
import { alongCache } from '../services/cache/index.js';
import { ALONG_KINDS, findAlong } from '../services/google/places.js';

const MAX_LINE = 4000; // characters; the app sends about 1,000 for one part of a route

/** GET /api/along?kind=petrol|food|hotels|ev&line=<encoded polyline>: places near one part of a route. */
export async function alongController(p) {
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
