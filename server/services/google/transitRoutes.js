/** Train and bus routes, with fares, stops and waiting times. */
import { BUS_FARE_PER_KM } from '../../config/env.js';
import { computeRoutes, DRIVE_MASK, waypoint } from './routesClient.js';
import { departureIso, hhmm } from '../../utils/departure.js';
import { km, mins } from '../../utils/units.js';

/** Routes API vehicle type → our transport mode. */
function modeOf(vehicleType = '') {
  const t = vehicleType.toUpperCase();
  if (t === 'FUNICULAR' || t === 'CABLE_CAR') return 'toytrain';
  if (t.includes('RAIL') || t.includes('TRAIN') || t === 'SUBWAY' || t === 'TRAM' || t === 'MONORAIL') return 'train';
  if (t.includes('BUS') || t === 'TROLLEYBUS') return 'bus';
  if (t === 'SHARE_TAXI') return 'car';
  return 'bus';
}

const ms = (iso) => Date.parse(iso);

const point = (stop) =>
  stop?.location?.latLng ? { lat: stop.location.latLng.latitude, lng: stop.location.latLng.longitude } : undefined;

/** Sums one field across legs. */
const total = (legs, field) => legs.reduce((s, l) => s + (l[field] || 0), 0);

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
export async function transitRoutes({ origin, destination, departAt }) {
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
