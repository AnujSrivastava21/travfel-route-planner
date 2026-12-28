import { getJson, restartHint } from './http.js';

const asPoints = (points) => points.map((p) => `${p.lat},${p.lng}`).join(';');

/**
 * Driving route through the points in order: from, then the stops, then to.
 * Returns { distance (km), duration (min), encodedPath, legs }.
 */
export async function fetchRoad(points) {
  const road = await getJson('road', { points: asPoints(points) }, { missing: restartHint('The road route') });
  if (!road.encodedPath) throw new Error('Google found no driving route through these points');
  return road;
}

/**
 * Up to three driving routes from → to with no stops, for comparing side by side.
 * Returns [{ distance (km), duration (min), via, tolls: { known, amount (₹) }, encodedPath }].
 */
export async function fetchRouteChoices(from, to) {
  const body = await getJson('road', { points: asPoints([from, to]), alternatives: '1' }, { missing: restartHint('The route comparison') });
  return body.routes || [];
}
