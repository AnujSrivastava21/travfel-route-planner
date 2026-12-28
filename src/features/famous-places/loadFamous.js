import { famousIn } from '@/data/famousPlaces.js';
import { haversineKm } from '@/shared/lib/geo.js';
import { fetchSights } from '@/services/places.service.js';

const MAX_KM = 150; // a match further from the city than this is a different place with the same name

// Google's place types → our kinds, for cities without a list of their own. The first match wins.
const KIND_OF_TYPE = [
  ['hindu_temple', 'temple'], ['mosque', 'mosque'], ['church', 'church'], ['museum', 'museum'], ['art_gallery', 'museum'],
  ['beach', 'beach'], ['lake', 'lake'], ['national_park', 'garden'], ['zoo', 'garden'], ['botanical_garden', 'garden'],
  ['garden', 'garden'], ['park', 'garden'], ['market', 'market'], ['monument', 'monument'], ['historical_landmark', 'monument'],
];

/** Up to seven famous places of a city: from our own list, or from Google with the most reviewed first. */
export async function loadFamous(cityName) {
  const known = famousIn(cityName);
  if (known) return known;
  const found = await fetchSights(`famous tourist attractions in ${cityName}`, 10, true);
  return found
    .filter((p) => p.lat != null && !p.types?.includes('locality'))
    .slice(0, 7)
    .map((p) => ({ ...p, kind: KIND_OF_TYPE.find(([type]) => p.types?.includes(type))?.[1] || 'place' }));
}

const located = new Map(); // "name|city" → the place with its coordinates

/** The place with its coordinates. Those of our own list are looked up here, only when they are needed. */
export async function locateFamous(place, city) {
  if (place.lat != null) return place;
  const key = `${place.name}|${city.name}`;
  if (!located.has(key)) {
    const [hit] = await fetchSights(`${place.name}, ${city.name}`, 1);
    if (!hit || hit.lat == null || (city.lat != null && haversineKm(hit, city) > MAX_KM)) throw new Error('not found');
    located.set(key, { name: place.name, address: hit.address, lat: hit.lat, lng: hit.lng });
  }
  return located.get(key);
}
