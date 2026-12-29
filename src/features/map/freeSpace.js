/** Finds out which parts of the map are free, so that labels do not cover pins, cards or each other. */

const GAP = 4;

/** Everything that stands on the map: pins, labels and the map's own buttons. */
const THINGS = '.leaflet-marker-pane .leaflet-marker-icon > *, .pin-wrapper, .leaflet-control'; // .pin-wrapper: where a pin lands, while it still drops

/** Whether two boxes on screen touch, or nearly touch. */
export const hits = (a, b) => a.left < b.right + GAP && a.right > b.left - GAP && a.top < b.bottom + GAP && a.bottom > b.top - GAP;

/** A box of a width and height around a point on screen. */
export const boxAround = (x, y, w, h) => ({ left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2 });

export const isWithin = (box, view) => box.left >= view.left && box.right <= view.right && box.top >= view.top && box.bottom <= view.bottom;

/** The box of an element. The label with the km grows when it appears, so for that one it is the box it will have. */
function boxOf(el) {
  if (!el.classList.contains('route-badge')) return el.getBoundingClientRect();
  const at = el.parentElement.getBoundingClientRect();
  const [x, y] = (el.style.translate || '0 0').split(' ').map(parseFloat); // moved by clearBadge.js
  return boxAround(at.left + x, at.top + (y || 0), el.offsetWidth, el.offsetHeight);
}

/** The boxes of everything on the map, but not of these elements. */
export const takenBoxes = (frame, except) => [...frame.querySelectorAll(THINGS)].filter((el) => !except.includes(el)).map(boxOf);

/** The box of the card, bar or menu that lies over the map here, or null. */
export function coverOf(box, frame) {
  for (const y of [box.top, box.bottom]) {
    for (const x of [box.left, (box.left + box.right) / 2, box.right]) {
      let el = document.elementFromPoint(x, y);
      if (!el || frame.contains(el) || el.contains(frame)) continue;
      while (el.parentElement && !el.parentElement.contains(frame) && getComputedStyle(el.parentElement).pointerEvents !== 'none') el = el.parentElement;
      return el.getBoundingClientRect();
    }
  }
  return null;
}
