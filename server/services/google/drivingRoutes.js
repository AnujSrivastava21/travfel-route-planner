/** Driving routes: the road of a trip, and other roads to compare it with. */
import { computeRoutes, DRIVE_MASK, waypoint } from './routesClient.js';
import { km, mins } from '../../utils/units.js';

/**
 * Driving route from the first point to the last, passing the points in between in the order given.
 * Returns { distance (km), duration (min), encodedPath }, or null when Google finds no route.
 */
export async function roadRoute(points) {
  const origin = points[0];
  const destination = points[points.length - 1];
  const via = points.slice(1, -1).map(waypoint);
  const body = {
    origin: waypoint(origin),
    destination: waypoint(destination),
    travelMode: 'DRIVE',
    // Traffic-aware: times use current traffic, so they match a real trip better than empty-road times.
    routingPreference: 'TRAFFIC_AWARE',
    languageCode: 'en-IN',
    units: 'METRIC',
  };
  if (via.length) body.intermediates = via;
  // Legs: one per pair of points in order, so the app can show the distance from stop to stop.
  const ROAD_MASK = `${DRIVE_MASK},routes.legs.distanceMeters,routes.legs.duration`;
  const found = await computeRoutes(body, ROAD_MASK);
  const r = found[0];
  if (!r) return null;
  return {
    distance: km(r.distanceMeters),
    duration: mins(r.duration),
    encodedPath: r.polyline?.encodedPolyline,
    legs: (r.legs || []).map((l) => ({ distance: km(l.distanceMeters), duration: mins(l.duration) })),
  };
}

const COMPARE_MASK =
  'routes.distanceMeters,routes.duration,routes.description,routes.polyline.encodedPolyline,routes.travelAdvisory.tollInfo';

/**
 * Toll cost of one route in rupees. Google leaves tollInfo out when it expects no tolls (amount 0), and sends it
 * without a price when there are tolls but it does not know the cost (known: false).
 */
function tollsOf(route) {
  const info = route.travelAdvisory?.tollInfo;
  if (!info) return { known: true, amount: 0 };
  if (!info.estimatedPrice?.length) return { known: false, amount: null };
  const amount = info.estimatedPrice.reduce((sum, m) => sum + Number(m.units || 0) + (m.nanos || 0) / 1e9, 0);
  return { known: true, amount: Math.round(amount) };
}

/**
 * Up to three driving routes from origin to destination (no stops), for comparing.
 * Each: { distance (km), duration (min), via, tolls: { known, amount }, encodedPath }.
 */
export async function alternativeRoutes(origin, destination) {
  const found = await computeRoutes(
    {
      origin: waypoint(origin),
      destination: waypoint(destination),
      travelMode: 'DRIVE',
      routingPreference: 'TRAFFIC_AWARE',
      computeAlternativeRoutes: true,
      extraComputations: ['TOLLS'],
      routeModifiers: { tollPasses: ['IN_FASTAG'] }, // without this Google gives the higher cash price
      languageCode: 'en-IN',
      units: 'METRIC',
    },
    COMPARE_MASK
  );
  return found.slice(0, 3).map((r) => ({
    distance: km(r.distanceMeters),
    duration: mins(r.duration),
    via: r.description || '',
    tolls: tollsOf(r),
    encodedPath: r.polyline?.encodedPolyline,
  }));
}
