import { KEYS } from '../config/env.js';
import { json } from '../http/result.js';
import { stationCache } from '../services/cache/index.js';
import { findStation } from '../services/google/places.js';

/** GET /api/stations?city=Gaya&kind=train|bus */
export async function stationsController(p) {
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
