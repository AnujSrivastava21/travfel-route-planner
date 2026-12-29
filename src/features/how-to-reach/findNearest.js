import { AIRPORTS } from '../../data/reach/airports.js';
import { CITIES, NEAR_KM } from '../../data/reach/cities.js';
import { HILLS } from '../../data/reach/hills.js';
import { STATIONS } from '../../data/reach/stations.js';
import { haversineKm, inRing, nearestOnPath } from '../../shared/lib/geo.js';

const SAME_AREA_KM = 6; // stations this much farther than the nearest one are compared by their number of trains
const IN_CITY_KM = 6;
const SURE_KM = 25; // up to here the road is about ROAD times the straight line. Farther away nobody can tell without a map
const ROAD = 1.25;
const TOO_FAR_KM = 400; // outside India
const OFF_ROAD_KM = 20; // a station up to here beside the road counts as on the road
const BORROW_KM = 120; // a place in the hills uses the station of a known place up to here

const toPlace = ([code, name, lat, lng]) => ({ code, name, lat, lng });
const byCode = (list, code) => toPlace(list.find((entry) => entry[0] === code));

/**
 * How far it is, as a text key of the locales and its number.
 *   { key: 'reachInCity' } | { key: 'reachAbout', km } | { key: 'reachMore', km }: the road is never shorter than the straight line
 */
function farText(straight) {
  if (straight < IN_CITY_KM) return { key: 'reachInCity' };
  if (straight <= SURE_KM) return { key: 'reachAbout', km: Math.round(straight * ROAD) };
  return { key: 'reachMore', km: Math.floor(straight / 10) * 10 };
}

/** The nearest entry of a list. Of several in the same area, the one with the most trains. */
function nearestOf(list, point) {
  const near = list.map((entry) => ({ entry, km: haversineKm(point, { lat: entry[2], lng: entry[3] }) })).sort((a, b) => a.km - b.km);
  if (near[0].km > TOO_FAR_KM) return null;
  const area = near.filter((n) => n.km <= near[0].km + SAME_AREA_KM);
  const best = area.reduce((a, b) => ((b.entry[4] ?? 0) > (a.entry[4] ?? 0) ? b : a));
  return { ...toPlace(best.entry), far: farText(best.km) };
}

/** The city of cities.js that a point belongs to. */
function cityAt(point) {
  const near = CITIES.map((city) => ({ city, km: haversineKm(point, { lat: city.at[0], lng: city.at[1] }) })).sort((a, b) => a.km - b.km)[0];
  return near.km <= NEAR_KM ? near.city : null;
}

/**
 * The road of the trip, seen from one city: how far each point of it is from the city.
 *   path: its [lat, lng] points, beginning at the city. km: its length
 */
function roadFrom({ path = [], km = 0 } = {}) {
  if (path.length < 2) return null;
  const at = [0];
  for (let i = 1; i < path.length; i++) {
    at.push(at[i - 1] + haversineKm({ lat: path[i - 1][0], lng: path[i - 1][1] }, { lat: path[i][0], lng: path[i][1] }));
  }
  const line = at[at.length - 1];
  return { path, at, scale: km > 0 && line > 0 ? km / line : 1 };
}

/** The km by road from the city to an entry, or null when it is not on the road of the trip. */
function kmOnRoad(entry, road) {
  if (!road) return null;
  const { offKm, index, t } = nearestOnPath({ lat: entry[2], lng: entry[3] }, road.path);
  if (offKm > OFF_ROAD_KM) return null;
  const along = road.at[index] + t * (road.at[Math.min(index + 1, road.at.length - 1)] - road.at[index]);
  return along * road.scale + offKm * ROAD;
}

/** In the hills: the first station or airport that the road comes to. */
function firstOnRoad(list, point, road) {
  const onRoad = list
    .filter((entry) => haversineKm(point, { lat: entry[2], lng: entry[3] }) < TOO_FAR_KM)
    .map((entry) => ({ entry, km: kmOnRoad(entry, road) }))
    .filter(({ km }) => km !== null)
    .sort((a, b) => a.km - b.km);
  if (!onRoad.length) return null;
  return { ...toPlace(onRoad[0].entry), far: byRoad(onRoad[0].km) };
}

/** In the hills, when the road of the trip has none: what is known for the nearest place of cities.js. */
function borrowed(mode, list, point) {
  const near = CITIES.filter((city) => city[mode])
    .map((city) => ({ city, km: haversineKm(point, { lat: city.at[0], lng: city.at[1] }) }))
    .sort((a, b) => a.km - b.km)[0];
  if (near.km > BORROW_KM) return null;
  const place = byCode(list, near.city[mode][0]);
  return { ...place, far: farText(haversineKm(point, place)) };
}

const byRoad = (km) => (km < IN_CITY_KM ? { key: 'reachInCity' } : { key: 'reachAbout', km: Math.round(km) });

function find(mode, list, point, city, road) {
  if (city?.[mode]) {
    const [code, km] = city[mode];
    const measured = km <= SURE_KM ? null : kmOnRoad(list.find((entry) => entry[0] === code), road);
    return { ...byCode(list, code), far: byRoad(measured ?? km) };
  }
  const nearest = nearestOf(list, point);
  if (nearest && nearest.far.key === 'reachMore' && inRing([point.lat, point.lng], HILLS)) {
    return firstOnRoad(list, point, road) ?? borrowed(mode, list, point) ?? nearest;
  }
  return nearest;
}

/**
 * The station, the airport and the bus stand for a city: { train, flight, bus }.
 * Each is { name, code, lat, lng, far } or null. A bus stand has no code and no position: it is in the city.
 *   road: { path, km }, the road of the trip beginning at this city. Without it the hills are less exact
 *
 * 1. What cities.js says. 2. The nearest one on the map. 3. In the hills, where a mountain can be in between, the first one on the road.
 */
export function findNearest(point, road) {
  const city = cityAt(point);
  const line = roadFrom(road);
  return {
    train: find('train', STATIONS, point, city, line),
    flight: find('flight', AIRPORTS, point, city, line),
    bus: city?.bus ? { name: city.bus, code: null, far: { key: 'reachInCity' } } : null,
  };
}
