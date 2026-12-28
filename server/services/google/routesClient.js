/** The one call to Google Routes API (computeRoutes). Used by drivingRoutes.js and transitRoutes.js. */
import { KEYS } from '../../config/env.js';

const ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';

export const DRIVE_MASK = 'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline';

/** A point of the app → a point of Google. */
export const waypoint = (p) => ({ location: { latLng: { latitude: p.lat, longitude: p.lng } } });

/** fieldMask names the fields to get back. Ask only for what is used: more fields can cost more. */
export async function computeRoutes(body, fieldMask) {
  const res = await fetch(ROUTES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': KEYS.routes,
      'X-Goog-FieldMask': fieldMask, // only the fields we use, which keeps requests cheap
    },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`${json.error?.status || res.status}: ${json.error?.message || 'Routes API error'}`);
  }
  return json.routes || [];
}
