/**
 * Google Maps Platform calls used by the app:
 *   - Routes API (computeRoutes)  → transit legs, fares, stops, road path, layover times
 *   - Geocoding API               → finds any place in India by name
 *   - Places API (New)            → railway stations and bus stands in a city
 *
 * Keys are read from environment variables (see .env.example). Set them in .env locally,
 * and in the Vercel project settings when deployed.
 */
import { createCache } from './cache.mjs';

const KEY =
  process.env.GOOGLE_MAPS_API_KEY ||
  process.env.GOOGLE_GEOCODING_API_KEY ||
  process.env.GOOGLE_ROUTES_API_KEY ||
  process.env.GOOGLE_DIRECTIONS_API_KEY ||
  '';
const ROUTES_KEY = process.env.GOOGLE_ROUTES_API_KEY || process.env.GOOGLE_DIRECTIONS_API_KEY || KEY;
// Reads PLACES_API_KEY, or PLACES_API as named in .env.example.
const PLACES_KEY = process.env.PLACES_API_KEY || process.env.PLACES_API || KEY;

/** Which key serves which feature. Empty means the feature is not configured. */
export const KEYS = { geocode: KEY, routes: ROUTES_KEY, places: PLACES_KEY };

const ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';
const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';
const PLACES_URL = 'https://places.googleapis.com/v1/places:searchText';
const TZ = 'Asia/Kolkata';
// Google gives no fare for most Indian bus routes. Bus fares are estimated as distance × this rate (₹ per km).
const BUS_FARE_PER_KM = Number(process.env.BUS_FARE_PER_KM) || 1.2;

// Live routes change through the day (10 minutes); places and stations hardly change (7 days).
const DAY = 24 * 3_600_000;
export const routeCache = createCache({ max: 300, ttlMs: 10 * 60_000 });
export const placeCache = createCache({ max: 2000, ttlMs: 7 * DAY });
export const stationCache = createCache({ max: 1000, ttlMs: 7 * DAY });
export const sightCache = createCache({ max: 500, ttlMs: 7 * DAY });
export const alongCache = createCache({ max: 500, ttlMs: DAY });

/** Coordinates to 3 decimals (about 100 m), so nearby taps share one cache entry. */
export const coordKey = (lat, lng) => `${lat.toFixed(3)},${lng.toFixed(3)}`;

/**
 * Departure times are grouped into 15-minute buckets, so 11:02 and 11:09 share one cache entry.
 * The bucket start (11:00) is what Google is asked for. "now" means the current time.
 */
export function bucketDeparture(hhmm) {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return 'now';
  const [h, m] = hhmm.split(':').map(Number);
  const minutes = Math.floor((h * 60 + m) / 15) * 15;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Mode groups used for filtering, the same groups the app's tabs use. */
const GROUP_OF = { train: 'train', toytrain: 'train', flight: 'train', bus: 'bus', car: 'bus' };

/**
 * Filters and sorts route options. Works on the full cached result, so one cache entry serves every filter.
 *   modes=train,bus       keep options that use at least one leg of these groups
 *   maxChanges=1          keep options with at most this many changes
 *   sort=fastest|cheapest|fewest
 */
export function applyFilters(data, p) {
  let options = data.options;
  const modes = p.get('modes')?.split(',').filter(Boolean) || [];
  if (modes.length) options = options.filter((o) => o.legs.some((l) => modes.includes(GROUP_OF[l.mode])));

  const maxChanges = Number(p.get('maxChanges'));
  if (p.get('maxChanges') !== null && !Number.isNaN(maxChanges)) {
    options = options.filter((o) => o.legs.length - 1 <= maxChanges);
  }

  const sumOf = (o, key) => o.legs.reduce((sum, l) => sum + (l[key] || 0), 0);
  const sort = p.get('sort');
  if (sort === 'fastest') options = [...options].sort((a, b) => sumOf(a, 'duration') - sumOf(b, 'duration'));
  if (sort === 'cheapest') options = [...options].sort((a, b) => sumOf(a, 'price') - sumOf(b, 'price'));
  if (sort === 'fewest') options = [...options].sort((a, b) => a.legs.length - b.legs.length);

  return { ...data, options };
}

/* ---------- helpers ---------- */

/** Routes API vehicle type → our transport mode (see src/data/modes.js). */
function modeOf(vehicleType = '') {
  const t = vehicleType.toUpperCase();
  if (t === 'FUNICULAR' || t === 'CABLE_CAR') return 'toytrain';
  if (t.includes('RAIL') || t.includes('TRAIN') || t === 'SUBWAY' || t === 'TRAM' || t === 'MONORAIL') return 'train';
  if (t.includes('BUS') || t === 'TROLLEYBUS') return 'bus';
  if (t === 'SHARE_TAXI') return 'car';
  return 'bus';
}

/** Routes API durations look like "1234s". Returns seconds. */
const secs = (s) => Number(String(s || '0').replace('s', '')) || 0;
const mins = (s) => Math.round(secs(s) / 60);
const km = (meters) => Math.round((meters || 0) / 100) / 10;
const ms = (iso) => Date.parse(iso);

/** RFC 3339 time → 'HH:MM' in India time. */
function hhmm(iso) {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }).format(new Date(iso));
}

/**
 * Departure time for the request, as RFC 3339 UTC.
 * 'HH:MM' means the next future occurrence in India time. No time means "now".
 */
function departureIso(hhmmText) {
  const now = new Date();
  if (!hhmmText || !/^\d{2}:\d{2}$/.test(hhmmText)) return new Date(now.getTime() + 60000).toISOString();
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(now); // YYYY-MM-DD
  let t = new Date(`${today}T${hhmmText}:00+05:30`);
  if (t.getTime() < now.getTime() + 60000) t = new Date(t.getTime() + 86400000);
  return t.toISOString();
}

const point = (stop) =>
  stop?.location?.latLng ? { lat: stop.location.latLng.latitude, lng: stop.location.latLng.longitude } : undefined;

const waypoint = (p) => ({ location: { latLng: { latitude: p.lat, longitude: p.lng } } });

/** Sums one field across legs. */
const total = (legs, field) => legs.reduce((s, l) => s + (l[field] || 0), 0);

/* ---------- Routes API ---------- */

async function computeRoutes(body, fieldMask) {
  const res = await fetch(ROUTES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': ROUTES_KEY,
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

const TRANSIT_MASK = [
  'routes.distanceMeters',
  'routes.duration',
  'routes.travelAdvisory.transitFare',
  'routes.legs.steps.travelMode',
  'routes.legs.steps.distanceMeters',
  'routes.legs.steps.staticDuration',
  'routes.legs.steps.polyline.encodedPolyline',
  'routes.legs.steps.transitDetails',
].join(',');

const DRIVE_MASK = 'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline';

/** One transit route → our option shape, with real fares, stops, road path and layover times. */
function toOption(route, index) {
  const steps = (route.legs || [])
    .flatMap((l) => l.steps || [])
    .filter((s) => s.travelMode === 'TRANSIT' && s.transitDetails);
  if (!steps.length) return null;

  const fare = route.travelAdvisory?.transitFare;
  const fareAmount = fare ? Number(fare.units || 0) + (fare.nanos || 0) / 1e9 : 0;
  const totalMeters = steps.reduce((s, st) => s + (st.distanceMeters || 0), 0) || 1;
  let estimatedAny = false;

  const legs = steps.map((st) => {
    const td = st.transitDetails;
    const stop = td.stopDetails || {};
    const line = td.transitLine || {};
    const mode = modeOf(line.vehicle?.type);
    // Real fare share when Google gives one; otherwise bus/car legs get an estimate from distance.
    let price = null;
    let priceEstimated = false;
    if (fare) price = Math.round((fareAmount * (st.distanceMeters || 0)) / totalMeters);
    else if (mode === 'bus' || mode === 'car') {
      price = Math.round(((st.distanceMeters || 0) / 1000) * BUS_FARE_PER_KM);
      priceEstimated = true;
      estimatedAny = true;
    }
    return {
      from: stop.departureStop?.name || 'Boarding stop',
      to: stop.arrivalStop?.name || 'Alighting stop',
      mode,
      operator: `${line.agencies?.[0]?.name || 'Transit'} ${line.nameShort || line.name || ''}`.trim(),
      distance: km(st.distanceMeters),
      duration: mins(st.staticDuration),
      price,
      priceEstimated,
      stops: td.stopCount || 0,
      fromPoint: point(stop.departureStop),
      toPoint: point(stop.arrivalStop),
      encodedPath: st.polyline?.encodedPolyline, // real track of this leg
      departs: stop.departureTime,
      arrives: stop.arrivalTime,
    };
  });

  // Real layover: gap between one leg's arrival and the next leg's departure.
  const gaps = [];
  for (let i = 1; i < legs.length; i++) {
    const gap = (ms(legs[i].departs) - ms(legs[i - 1].arrives)) / 60000;
    if (Number.isFinite(gap) && gap >= 0) gaps.push(gap);
  }
  const layoverMins = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : 0;

  return {
    id: `route-${index}`,
    title: legs.length > 1 ? `via ${legs[0].to}` : 'Direct',
    startTime: legs[0].departs ? hhmm(legs[0].departs) : '00:00',
    layoverMins,
    fare: fare
      ? { amount: Math.round(fareAmount), currency: fare.currencyCode || 'INR', estimated: false }
      : estimatedAny
        ? { amount: legs.reduce((s, l) => s + (l.price || 0), 0), currency: 'INR', estimated: true }
        : null,
    legs: legs.map(({ departs, arrives, ...leg }) => leg),
  };
}

/** Finds transit options (and a road estimate) between two points. */
export async function routes({ origin, destination, departAt }) {
  const o = waypoint(origin);
  const d = waypoint(destination);

  const [transit, driving] = await Promise.all([
    computeRoutes(
      {
        origin: o,
        destination: d,
        travelMode: 'TRANSIT',
        computeAlternativeRoutes: true,
        departureTime: departureIso(departAt),
        transitPreferences: {
          routingPreference: 'FEWER_TRANSFERS',
          allowedTravelModes: ['BUS', 'SUBWAY', 'TRAIN', 'LIGHT_RAIL', 'RAIL'],
        },
        languageCode: 'en-IN',
        units: 'METRIC',
      },
      TRANSIT_MASK
    ),
    computeRoutes({ origin: o, destination: d, travelMode: 'DRIVE', languageCode: 'en-IN', units: 'METRIC' }, DRIVE_MASK),
  ]);

  // Drop duplicate options (same legs, times and stops), then number the rest.
  const seen = new Set();
  const options = transit
    .map(toOption)
    .filter(Boolean)
    .filter((o) => {
      const key = o.legs.map((l) => `${l.from}|${l.to}|${l.operator}|${l.duration}`).join('>') + `|${o.startTime}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((o, i) => ({ ...o, id: `route-${i}` }));

  // "By train" = fastest option made only of train legs. Null when none exists (no mixed bus/train totals).
  const railOnly = options
    .filter((o) => o.legs.every((l) => l.mode === 'train'))
    .sort((a, b) => total(a.legs, 'duration') - total(b.legs, 'duration'))[0];

  const road = driving[0];

  const direct = {
    road: road
      ? { distance: km(road.distanceMeters), duration: mins(road.duration), encodedPath: road.polyline?.encodedPolyline }
      : null,
    train: railOnly
      ? { distance: total(railOnly.legs, 'distance'), duration: total(railOnly.legs, 'duration') }
      : null,
  };

  return { options, direct, source: 'google-routes' };
}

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

/* ---------- Geocoding API ---------- */

/** Looks up one place in India by name. Returns { name, lat, lng }. Throws status 404 when nothing matches. */
export async function findPlace(q) {
  const geo = new URL(GEOCODE_URL);
  geo.search = new URLSearchParams({ address: `${q}, India`, region: 'in', key: KEY }).toString();
  const body = await (await fetch(geo)).json();
  if (body.status !== 'OK' || !body.results.length) {
    const err = new Error(`No place found for "${q}"`);
    err.status = 404;
    throw err;
  }
  const first = body.results[0];
  const locality = first.address_components.find((c) => c.types.includes('locality'))?.long_name;
  return { name: locality || q, lat: first.geometry.location.lat, lng: first.geometry.location.lng };
}

/* ---------- Places API (New) ---------- */

/**
 * Finds up to `max` places that match a text query, such as "saffron farm Pampore".
 * Returns [{ name, address, lat, lng }]. An empty list means nothing matched.
 * With famous, only tourist attractions, the most reviewed first. The review count is in a dearer price tier.
 */
export async function findPlaces(textQuery, max = 5, famous = false) {
  const r = await fetch(PLACES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': PLACES_KEY,
      'X-Goog-FieldMask': `places.displayName,places.formattedAddress,places.location,places.types${famous ? ',places.userRatingCount' : ''}`,
    },
    body: JSON.stringify({
      textQuery,
      regionCode: 'IN',
      maxResultCount: famous ? 20 : max, // look at more, so the best known are among them
      ...(famous && { includedType: 'tourist_attraction' }),
    }),
  });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error?.message || `Places API returned ${r.status}`);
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
  const r = await fetch(PLACES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': PLACES_KEY,
      'X-Goog-FieldMask': 'places.displayName,places.location',
    },
    body: JSON.stringify({ textQuery: `${kind} in ${city}, India`, regionCode: 'IN', maxResultCount: 1 }),
  });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error?.message || `Places API returned ${r.status}`);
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
  const r = await fetch(PLACES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': PLACES_KEY,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location',
    },
    body: JSON.stringify({
      ...ALONG_KINDS[kind],
      strictTypeFiltering: true,
      regionCode: 'IN',
      pageSize: max,
      searchAlongRouteParameters: { polyline: { encodedPolyline: line } },
    }),
  });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error?.message || `Places API returned ${r.status}`);
  return (body.places || [])
    .filter((p) => p.displayName?.text && p.location)
    .map((p) => ({ name: p.displayName.text, address: p.formattedAddress || '', lat: p.location.latitude, lng: p.location.longitude, googleId: p.id }));
}
