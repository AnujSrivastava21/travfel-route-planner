import L from 'leaflet';
import { iconSvg } from '@/shared/components/Icon.jsx';

const FLIGHT_MS = 2600; // from take-off to landing
const START_MS = 250;
const SIZE = 34; // of the plane, in px
const JUMP = 0.7; // how much bigger the plane is in the middle, when it is high

/**
 * Lets a plane fly along a curve once: it takes off small, grows as it climbs, draws its line behind it, and lands. Its shadow
 * stays on the ground below.
 *   line   : the Leaflet line of the flight, drawn along with the plane
 *   curve  : its [lat, lng] points   ground: as many points for the shadow
 *   wait   : ms until the map stands still
 * Returns a function that stops it and shows the whole line.
 */
export function flyPlane({ map, layer, line, curve, ground, wait }) {
  const last = curve.length - 1;
  const piece = (className, html, zIndexOffset) =>
    L.marker(curve[0], { interactive: false, keyboard: false, zIndexOffset, icon: L.divIcon({ className: 'plane-mark', html: `<div class="${className}">${html}</div>`, iconSize: [0, 0] }) }).addTo(layer);
  const shadow = piece('plane-shadow', iconSvg('flight', SIZE), 1100);
  const plane = piece('plane', iconSvg('flight', SIZE), 1200);
  const [planeEl, shadowEl] = [plane, shadow].map((m) => m.getElement().firstElementChild);
  let frame = 0;
  let timer = 0;

  /** The point of a line at a share of the way, between two of its points. */
  const at = (points, share) => {
    const i = Math.min(last - 1, Math.floor(share * last));
    const t = share * last - i;
    return points[i].map((v, k) => v + (points[i + 1][k] - v) * t);
  };
  const turn = (points, share) => {
    const [a, b] = [Math.max(0, share - 0.01), Math.min(1, share + 0.01)].map((s) => map.latLngToLayerPoint(at(points, s)));
    return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90; // the picture of the plane looks up
  };

  function show(share) {
    const high = Math.sin(Math.PI * share);
    const here = at(curve, share);
    plane.setLatLng(here);
    shadow.setLatLng(at(ground, share));
    line.setLatLngs([...curve.slice(0, Math.floor(share * last) + 1), here]);
    planeEl.style.transform = `rotate(${turn(curve, share)}deg) scale(${0.75 + JUMP * high})`;
    shadowEl.style.transform = `rotate(${turn(ground, share)}deg) scale(${0.7 + 0.15 * high})`;
    shadowEl.style.opacity = 0.32 - 0.18 * high; // fainter when the plane is high
  }

  function end() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    line.setLatLngs(curve);
    plane.remove();
    shadow.remove();
  }

  show(0);
  timer = setTimeout(() => {
    let began = null;
    const step = (now) => {
      began ??= now;
      const t = Math.min(1, (now - began) / FLIGHT_MS);
      show(t * t * (3 - 2 * t)); // slow at take-off and landing
      if (t < 1) {
        frame = requestAnimationFrame(step);
        return;
      }
      planeEl.classList.add('landed');
      shadowEl.classList.add('landed');
      timer = setTimeout(end, 500); // it has faded by then (ride.css)
    };
    frame = requestAnimationFrame(step);
  }, wait + START_MS);
  return end;
}
