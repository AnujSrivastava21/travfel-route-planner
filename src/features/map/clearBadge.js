import { boxAround, hits, isWithin } from './freeSpace.js';

/** How far the label may move from the road, in px: the nearest places first. */
const STEPS = [0, -46, 46, -62, 62, -80, 80]
  .flatMap((y) => [0, -26, 26, -52, 52].map((x) => [x, y]))
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));

/** Moves the label with km and time a little when it covers the pin or the name of From or To, as on a short road on a phone. */
export function clearBadge(map) {
  const badge = map.getContainer().querySelector('.route-badge');
  if (!badge) return;
  const view = map.getContainer().getBoundingClientRect();
  const at = badge.parentElement.getBoundingClientRect();
  const names = [...map.getContainer().querySelectorAll('.pin-wrapper, .pin-label')].map((el) => el.getBoundingClientRect());
  const isFree = ([x, y]) => {
    const box = boxAround(at.left + x, at.top + y, badge.offsetWidth, badge.offsetHeight);
    return isWithin(box, view) && !names.some((name) => hits(box, name));
  };
  const [x, y] = STEPS.find(isFree) ?? [0, 0];
  badge.style.translate = `${x}px ${y}px`;
}
