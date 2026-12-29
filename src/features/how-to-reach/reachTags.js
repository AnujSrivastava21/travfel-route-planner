/** The labels of "Show nearest" on the map. Their looks are in ReachTags.css. */
import L from 'leaflet';
import { isPhone } from '@/config/screen.js';
import { boxAround, coverOf, hits, isWithin, takenBoxes } from '@/features/map/freeSpace.js';
import { iconSvg } from '@/shared/components/Icon.jsx';

const AT_CITY_PX = 60; // a place this close to the pin of its city is listed at the city
const TOGETHER_PX = 40; // places this close to each other share one label

const px = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Sorts the places of one city: those at the city, and the others in bunches of neighbours, as they look at this zoom. */
function bunches(map, city, places) {
  const cityAt = map.latLngToContainerPoint([city.lat, city.lng]);
  const atCity = { at: [city.lat, city.lng], places: [], city: true };
  const far = [];
  for (const place of places) {
    const at = place.lat == null ? cityAt : map.latLngToContainerPoint([place.lat, place.lng]);
    if (px(at, cityAt) < AT_CITY_PX) {
      atCity.places.push(place);
      continue;
    }
    const near = far.find((bunch) => px(bunch.point, at) < TOGETHER_PX);
    if (near) near.places.push(place);
    else far.push({ at: [place.lat, place.lng], point: at, places: [place] });
  }
  return [...far, ...(atCity.places.length ? [atCity] : [])];
}

const html = (places) => places.map(({ mode, name, code }) => `<div><i>${iconSvg(mode, 10)}</i><span>${name}</span>${code ? `<span class="code-chip">${code}</span>` : ''}</div>`).join('');

/** Where a label may stand around its point, the best place first: [x, y] from the point to the middle of the label. */
const spots = (isCity, w, h) =>
  isCity
    ? [[0, 46 + h / 2], [24 + w / 2, -14], [-24 - w / 2, -14], [0, -34 - h / 2], [58 + w / 2, 20], [-58 - w / 2, 20]] // around the pin and its name
    : [[0, 12 + h / 2], [12 + w / 2, 0], [-12 - w / 2, 0], [0, -12 - h / 2], [0, 42 + h / 2], [46 + w / 2, 30], [-46 - w / 2, 30], [96 + w / 2, 0], [-96 - w / 2, 0], [0, -42 - h / 2]]; // the last six: around the label with the km

/** Stands a label at the first free spot: with names, or with icons only where there is no room for names, and on phones. */
function stand(tag, point, isCity, frame, taken) {
  const view = frame.getBoundingClientRect();
  for (const size of isPhone() ? ['icons'] : ['names', 'icons']) {
    tag.dataset.size = size;
    const { offsetWidth: w, offsetHeight: h } = tag;
    for (const [x, y] of spots(isCity, w, h)) {
      const box = boxAround(view.left + point.x + x, view.top + point.y + y, w, h);
      if (!isWithin(box, view) || taken.some((other) => hits(box, other)) || coverOf(box, frame)) continue;
      tag.style.left = `${x - w / 2}px`;
      tag.style.top = `${y - h / 2}px`;
      tag.classList.add('shown');
      taken.push(box);
      return;
    }
  }
}

/**
 * Draws the labels again, for the zoom of this moment.
 *   layer : the Leaflet group that holds them
 *   ends  : [{ city: { lat, lng }, places: [{ mode, name, code, lat, lng }] }] for From and To
 */
export function drawReachTags(map, layer, ends) {
  layer.clearLayers();
  const options = { interactive: false, keyboard: false, zIndexOffset: 500 };
  const all = ends.flatMap(({ city, places }) => bunches(map, city, places)).map((bunch) => {
    const dot = bunch.city ? '' : '<div class="reach-dot"></div>';
    const icon = L.divIcon({ className: 'reach-mark', html: `${dot}<div class="reach-tag">${html(bunch.places)}</div>`, iconSize: [0, 0] });
    return { bunch, tag: L.marker(bunch.at, { ...options, icon }).addTo(layer).getElement().querySelector('.reach-tag') };
  });
  const frame = map.getContainer();
  const taken = takenBoxes(frame, all.map(({ tag }) => tag));
  for (const { bunch, tag } of all) stand(tag, map.latLngToContainerPoint(bunch.at), Boolean(bunch.city), frame, taken);
}
