import { cityTitle } from '../data/famousPlaces.js';
/**
 * ROUTE SERVICE — live routes only, from our server (Google Routes API).
 *
 * fetchRouteOptions(from, to, { departAt })
 *   from / to : city objects { name, lat, lng }
 *   departAt  : 'HH:MM' departure time (India)
 *
 * Returns { options, direct, note }:
 *   options : route options with legs (mode, operator, from/to stops, duration, distance,
 *             price or null, fromPoint/toPoint, encodedPath)
 *   direct  : { road, train } totals, each { distance (km), duration (min) }, or null
 *   note    : message for the user when there is nothing to show (or null)
 *
 * Throws an Error with a readable message when the server or Google cannot answer.
 */

const LIVE_TIMEOUT_MS = 15000;

/** Calls our server, which calls Google Routes API. */
async function liveRoutes(from, to, departAt) {
  const query = new URLSearchParams({
    from: from.name,
    to: to.name,
    fromLat: from.lat,
    fromLng: from.lng,
    toLat: to.lat,
    toLng: to.lng,
  });
  if (departAt) query.set('departAt', departAt);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LIVE_TIMEOUT_MS);
  try {
    const res = await fetch(`/api/routes?${query}`, { signal: controller.signal });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `server returned ${res.status}`);
    return body;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('the server took too long to answer');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchRouteOptions(from, to, { departAt } = {}) {
  if (from.name === to.name) {
    return { options: [], direct: null, note: 'Choose two different places.' };
  }
  const body = await liveRoutes(from, to, departAt);
  if (!body.options.length) {
    return {
      options: [],
      direct: body.direct,
      note: `No transit routes found for ${from.name} → ${to.name} at ${departAt || 'this time'}.`,
    };
  }
  return { options: body.options, direct: body.direct, note: null };
}

/**
 * Looks up any place in India by name using the server (Geocoding API).
 * Returns { name, lat, lng }. Throws with a readable message if it can't.
 */
export async function lookupPlace(text) {
  const res = await fetch(`/api/places?q=${encodeURIComponent(text)}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `server returned ${res.status}`);
  return { ...body, name: cityTitle(body.name) }; // "delhi" → "Delhi"
}

/**
 * Places along the way for one search, such as "saffron farm Pampore".
 * Returns [{ name, address, lat, lng }]. Throws with a readable message when the server cannot answer.
 * With famous, only tourist attractions, the most reviewed first.
 */
export async function fetchSights(query, max = 5, famous = false) {
  const res = await fetch(`/api/sights?${new URLSearchParams({ q: query, max, ...(famous && { famous: 1 }) })}`);
  const body = await res.json().catch(() => ({}));
  if (res.status === 404) {
    throw new Error('The Stops feature is not on the server yet. Stop the server (Ctrl+C) and run npm run server again.');
  }
  if (!res.ok) throw new Error(body.error || `server returned ${res.status}`);
  return body.places || [];
}

/**
 * Driving route through the points in order: from, then the stops, then to.
 * Returns { distance (km), duration (min), encodedPath }, or null when there is no road route.
 */
export async function fetchRoad(points) {
  const query = points.map((p) => `${p.lat},${p.lng}`).join(';');
  const res = await fetch(`/api/road?${new URLSearchParams({ points: query })}`);
  const body = await res.json().catch(() => ({}));
  if (res.status === 404) {
    throw new Error('The road route is not on the server yet. Stop the server (Ctrl+C) and run npm run server again.');
  }
  if (!res.ok) throw new Error(body.error || `server returned ${res.status}`);
  if (!body.encodedPath) throw new Error('Google found no driving route through these points');
  return body;
}

/**
 * Up to three driving routes from → to with no stops, for comparing side by side.
 * Returns [{ distance (km), duration (min), via, tolls: { known, amount (₹) }, encodedPath }].
 */
export async function fetchRouteChoices(from, to) {
  const query = `${from.lat},${from.lng};${to.lat},${to.lng}`;
  const res = await fetch(`/api/road?${new URLSearchParams({ points: query, alternatives: '1' })}`);
  const body = await res.json().catch(() => ({}));
  if (res.status === 404) {
    throw new Error('The route comparison is not on the server yet. Stop the server (Ctrl+C) and run npm run server again.');
  }
  if (!res.ok) throw new Error(body.error || `server returned ${res.status}`);
  return body.routes || [];
}

/**
 * Places of one kind ('petrol', 'food', 'hotels' or 'ev') near one part of the route, given as an encoded polyline.
 * Returns [{ name, address, lat, lng, googleId }].
 */
export async function fetchAlong(kind, line) {
  const res = await fetch(`/api/along?${new URLSearchParams({ kind, line })}`);
  const body = await res.json().catch(() => ({}));
  if (res.status === 404) {
    throw new Error('This search is not on the server yet. Stop the server (Ctrl+C) and run npm run server again.');
  }
  if (!res.ok) throw new Error(body.error || `server returned ${res.status}`);
  return body.places || [];
}

const stationCache = new Map(); // "city|kind" → station, or null when none exists

/**
 * Finds a railway station (kind 'train') or bus stand (kind 'bus') in a city, using the server (Places API).
 * Returns { name, lat, lng }, or null when nothing is found. Throws when the server cannot answer.
 */
export async function lookupStation(city, kind) {
  const key = `${city}|${kind}`;
  if (stationCache.has(key)) return stationCache.get(key);
  const res = await fetch(`/api/stations?${new URLSearchParams({ city, kind })}`);
  const body = await res.json().catch(() => ({}));
  if (res.status === 404) {
    stationCache.set(key, null);
    return null;
  }
  if (!res.ok) throw new Error(body.error || `server returned ${res.status}`);
  stationCache.set(key, body);
  return body;
}
