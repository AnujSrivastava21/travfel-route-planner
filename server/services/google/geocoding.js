/** Google Geocoding API: a place name → its position. */
import { KEYS } from '../../config/env.js';

const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';

/** Looks up one place in India by name, or by Google's id when there is one. Returns { name, lat, lng }. Throws status 404 when nothing matches. */
export async function findPlace(q, id = '') {
  const geo = new URL(GEOCODE_URL);
  geo.search = new URLSearchParams({ ...(id ? { place_id: id } : { address: `${q}, India`, region: 'in' }), key: KEYS.geocode }).toString();
  const body = await (await fetch(geo)).json();
  if (body.status !== 'OK' || !body.results.length) {
    const err = new Error(`No place found for "${q}"`);
    err.status = 404;
    throw err;
  }
  const first = body.results[0];
  const locality = first.address_components.find((c) => c.types.includes('locality'))?.long_name;
  return { name: locality || q, lat: first.geometry.location.lat, lng: first.geometry.location.lng };
}
