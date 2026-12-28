import { placeId } from '@/shared/lib/place.js';

/** Which places are in the trip already, from its rows (useTripRows). */
export function addedPlaces(rows) {
  // The row a place to visit is attached to: 'from', 'to' or a stop's id. Null when it is not attached.
  const ownerOf = (p) => rows.find((r) => r.locals.some((l) => l.id === placeId(p)))?.key ?? null;
  const isStop = (p) => rows.some((r) => r.stop?.id === placeId(p));
  return { ownerOf, isAdded: (p) => isStop(p) || ownerOf(p) !== null };
}

// A city or town, as opposed to a sight, shop or station. These are Google's names.
const CITY_TYPES = ['locality', 'administrative_area_level_1', 'administrative_area_level_2', 'administrative_area_level_3'];
export const isCity = (p) => (p.types || []).some((type) => CITY_TYPES.includes(type));
