import { boxAround, coverOf, isWithin, takenBoxes, hits } from '@/features/map/freeSpace.js';
import { isInside } from './findPermits.js';

const STEP = 12; // how close together the places are that are tried, in px
const SIZES = ['full', 'name', 'sign']; // with less room: only the name of the state, then only the warning sign

/**
 * Moves the "Permit needed" labels to a free place in their state: on the part of the map in view, not under a card, and not over
 * a pin, the route label or each other. A label that stands well stays where it is. With little room a label gets smaller (SIZES),
 * and with none it is hidden; the note on the trip card says the same.
 * It must be quick, because it runs when the map stops: the places nearest to the middle of the state are tried first.
 *   labels: [{ marker, area }]
 */
export function placeLabels(map, labels) {
  const frame = map.getContainer();
  const view = frame.getBoundingClientRect();
  const own = labels.map(({ marker }) => marker.getElement()?.firstElementChild);
  const taken = takenBoxes(frame, own);

  labels.forEach(({ marker, area }, i) => {
    const label = own[i];
    if (!label) return;
    const found = SIZES.reduce((best, size) => best || find(label, size, marker, area), null);
    label.classList.toggle('shown', Boolean(found));
    if (!found) return;
    marker.setLatLng(found.at);
    taken.push(found.box);
  });

  /** The free place for a label of this size: where it is now, or else the one nearest to the middle of the state. */
  function find(label, size, marker, area) {
    label.dataset.size = size;
    const { offsetWidth: w, offsetHeight: h } = label;
    const spot = (x, y, at) => {
      const box = boxAround(view.left + x, view.top + y, w, h);
      if (!isWithin(box, view) || taken.some((other) => hits(box, other))) return null;
      const place = at || map.containerPointToLatLng([x, y]);
      if (!isInside([place.lat, place.lng], area)) return null;
      const cover = coverOf(box, frame);
      if (cover) taken.push(cover); // so the other places under this card are skipped at once
      return cover ? null : { at: place, box };
    };

    if (label.classList.contains('shown')) {
      const now = map.latLngToContainerPoint(marker.getLatLng());
      const same = spot(now.x, now.y, marker.getLatLng());
      if (same) return same;
    }
    const middle = map.latLngToContainerPoint(area.label);
    const tries = [];
    for (let x = w / 2; x < view.width - w / 2; x += STEP) {
      for (let y = h / 2; y < view.height - h / 2; y += STEP) tries.push([Math.hypot(x - middle.x, y - middle.y), x, y]);
    }
    tries.sort((a, b) => a[0] - b[0]);
    for (const [, x, y] of tries) {
      const found = spot(x, y);
      if (found) return found;
    }
    return null;
  }
}
