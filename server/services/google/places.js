/** Google Places API (New): search by words, cities while typing, stations, and places along a route. */
import { KEYS } from '../../config/env.js';

const PLACES_URL = 'https://places.googleapis.com/v1/places:searchText';
const AUTOCOMPLETE_URL = 'https://places.googleapis.com/v1/places:autocomplete';

/** The text search. fieldMask names the fields to get back: some fields put a search in a dearer price tier. */
async function searchText(fieldMask, query) {
  const r = await fetch(PLACES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': KEYS.places,
      'X-Goog-FieldMask': fieldMask,
    },
    body: JSON.stringify(query),
  });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error?.message || `Places API returned ${r.status}`);
  return body;
}

/**
 * Finds up to `max` places that match a text query, such as "saffron farm Pampore".
 * Returns [{ name, address, lat, lng }]. An empty list means nothing matched.
 * With famous, only tourist attractions, the most reviewed first. The review count is in a dearer price tier.
 */
export async function findPlaces(textQuery, max = 5, famous = false) {
  const body = await searchText(`places.displayName,places.formattedAddress,places.location,places.types${famous ? ',places.userRatingCount' : ''}`, {
    textQuery,
    regionCode: 'IN',
    maxResultCount: famous ? 20 : max, // look at more, so the best known are among them
    ...(famous && { includedType: 'tourist_attraction' }),
  });
  const found = body.places || [];
  if (famous) found.sort((a, b) => (b.userRatingCount || 0) - (a.userRatingCount || 0));
  return found.slice(0, max).map((p) => ({
    name: p.displayName?.text || textQuery,
    address: p.formattedAddress || '',
    lat: p.location?.latitude ?? null,
    lng: p.location?.longitude ?? null,
    types: p.types || [], // e.g. 'locality' for a city, 'tourist_attraction' for a sight
  }));
}

/** Finds the first railway station (train) or bus stand (bus) in a city. Throws status 404 when none. */
export async function findStation(city, kind) {
  const body = await searchText('places.displayName,places.location', { textQuery: `${kind} in ${city}, India`, regionCode: 'IN', maxResultCount: 1 });
  const first = body.places?.[0];
  if (!first) {
    const err = new Error(`No ${kind} found in ${city}`);
    err.status = 404;
    throw err;
  }
  return {
    name: first.displayName?.text || `${city} ${kind}`,
    lat: first.location.latitude,
    lng: first.location.longitude,
  };
}

/**
 * Cities in India whose name begins with what was typed, best first (Autocomplete). Returns [{ id, name, state }].
 * There is no position here: findPlace in geocoding.js gives it for the id, once a city is picked.
 */
export async function suggestCities(text) {
  const r = await fetch(AUTOCOMPLETE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': KEYS.places,
      'X-Goog-FieldMask': 'suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat',
    },
    body: JSON.stringify({ input: text, includedPrimaryTypes: ['(cities)'], includedRegionCodes: ['in'], languageCode: 'en' }),
  });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error?.message || `Places API returned ${r.status}`);
  return (body.suggestions || [])
    .map((s) => s.placePrediction)
    .filter((p) => p?.placeId && p.structuredFormat?.mainText?.text)
    .map((p) => ({
      id: p.placeId,
      name: p.structuredFormat.mainText.text,
      state: (p.structuredFormat.secondaryText?.text || '').replace(/,?\s*India$/, ''), // "Uttar Pradesh, India" → "Uttar Pradesh"
    }));
}

/** What each button searches for: the words, and Google's own type for that kind of place. */
export const ALONG_KINDS = {
  petrol: { textQuery: 'petrol pump', includedType: 'gas_station' },
  food: { textQuery: 'restaurant', includedType: 'restaurant' },
  hotels: { textQuery: 'hotel', includedType: 'lodging' },
  ev: { textQuery: 'EV charging station', includedType: 'electric_vehicle_charging_station' },
};

/**
 * Finds places of one kind near a route line (an encoded polyline). Returns [{ name, address, lat, lng, googleId }].
 * Only basic fields are asked for: ratings, opening hours and charger details put the search in a dearer price tier.
 */
export async function findAlong(kind, line, max = 20) {
  const body = await searchText('places.id,places.displayName,places.formattedAddress,places.location', {
    ...ALONG_KINDS[kind],
    strictTypeFiltering: true,
    regionCode: 'IN',
    pageSize: max,
    searchAlongRouteParameters: { polyline: { encodedPolyline: line } },
  });
  return (body.places || [])
    .filter((p) => p.displayName?.text && p.location)
    .map((p) => ({ name: p.displayName.text, address: p.formattedAddress || '', lat: p.location.latitude, lng: p.location.longitude, googleId: p.id }));
}
