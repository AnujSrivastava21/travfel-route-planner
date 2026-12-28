import { cityTitle } from '@/data/famousPlaces.js';
import { getJson, restartHint } from './http.js';

/**
 * Looks up any place in India by name (Geocoding API).
 * id: Google's id of the place, when it was picked from fetchCities.
 * Returns { name, lat, lng }. Throws with a readable message if it can't.
 */
export async function lookupPlace(text, id = null) {
  const place = await getJson('places', { q: text, ...(id && { id }) });
  return { ...place, name: cityTitle(place.name) }; // "delhi" → "Delhi"
}

/** Cities whose name begins with what is typed. Returns [{ id, name, state }]. */
export async function fetchCities(text) {
  const body = await getJson('cities', { q: text }, { missing: restartHint('The city list') });
  return body.cities || [];
}

/**
 * Places for one search, such as "saffron farm Pampore" (Places API).
 * Returns [{ name, address, lat, lng, types }]. With famous, only tourist attractions, the most reviewed first.
 */
export async function fetchSights(query, max = 5, famous = false) {
  const body = await getJson('sights', { q: query, max, ...(famous && { famous: 1 }) }, { missing: restartHint('The Stops feature') });
  return body.places || [];
}

/**
 * Places of one kind ('petrol', 'food', 'hotels' or 'ev') near one part of the route, given as an encoded polyline.
 * Returns [{ name, address, lat, lng, googleId }].
 */
export async function fetchAlong(kind, line) {
  const body = await getJson('along', { kind, line }, { missing: restartHint('This search') });
  return body.places || [];
}
