import { useMemo } from 'react';
import { distanceToPathKm, haversineKm } from '@/shared/lib/geo.js';
import { decodePolyline } from '@/shared/lib/polyline.js';

// A place counts as "not on your route" when it is further from the route line than this share of the trip,
// but never less than FAR_MIN_KM or more than FAR_MAX_KM. Delhi to Agra (about 180 km) allows about 18 km.
const FAR_SHARE = 0.1;
const FAR_MIN_KM = 10;
const FAR_MAX_KM = 50;

/** Returns farKm(place): how far it is from the route in km when that is too far to be on the way, otherwise null. */
export function useFarCheck({ from, to, stops, road }) {
  // The road when Google gave one, otherwise straight lines between the points.
  const path = useMemo(
    () => (road?.encodedPath ? decodePolyline(road.encodedPath) : [from, ...stops, to].map((p) => [p.lat, p.lng])),
    [road, from, to, stops]
  );
  const limitKm = Math.min(FAR_MAX_KM, Math.max(FAR_MIN_KM, haversineKm(from, to) * FAR_SHARE));

  return function farKm(place) {
    if (place.lat == null || place.lng == null) return null;
    const away = distanceToPathKm(place, path);
    return away > limitKm ? away : null;
  };
}
