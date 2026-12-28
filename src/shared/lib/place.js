import { haversineKm } from './geo.js';

/** A place is { name, lat, lng } and sometimes address, kind and more. These say when two of them are the same. */

/** Stable id of a place, so it is recognised across searches, links and saved trips. */
export const placeId = (p) => `${p.name}|${p.lat}|${p.lng}`;

export const samePlace = (a, b) => Boolean(a && b) && a.name === b.name && a.lat === b.lat && a.lng === b.lng;

const sameText = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * True when From and To are the same city. Each one is { place, text }: the chosen place (or null) and the text in the box.
 * Two chosen places are compared on the map, because India has different cities with the same name (Aurangabad, for example).
 */
export function isSameCity(from, to) {
  if (from.place && to.place) {
    const km = haversineKm(from.place, to.place);
    return km < 1 || (km < 30 && sameText(from.place.name, to.place.name));
  }
  return Boolean(from.text.trim()) && sameText(from.text, to.text);
}
