import { wantsCalm } from '@/config/screen.js';

const DRAW_MS = 1800;
const FLIGHT_MS = 1700; // the map has stopped moving by then, even if it does not say so

/** Whether the route may be animated: not when the user has turned animations off, or cannot see the page. */
export const canAnimate = () => !document.hidden && !wantsCalm();

/**
 * Draws a route from start to end, after the map has finished flying to it.
 *   lines  : the SVG paths of the route, the coloured one last
 *   onStart: called once, when the map has stopped and the drawing starts
 *   onStep : called with the share of the route drawn so far (0 to 1)
 *   onEnd  : called once, when the route is complete or the drawing is stopped
 * Returns a function that stops it and shows the whole route.
 */
export function drawRoute({ map, lines, onStart, onStep, onEnd }) {
  let frame = 0;
  let ended = false;
  const line = lines[lines.length - 1];
  // pathLength makes 1 the length of the line whatever the zoom, so the map can still be moved while it is drawn.
  for (const p of lines) {
    p.setAttribute('pathLength', '1');
    p.setAttribute('stroke-dasharray', '1 1');
    p.setAttribute('stroke-dashoffset', '1');
    p.style.visibility = 'hidden'; // otherwise the round line end shows as a dot
  }
  const head = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  head.setAttribute('r', '7');
  head.setAttribute('class', 'route-head');
  onStep(0);

  function end() {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    map.off('moveend', start);
    head.remove();
    for (const p of lines) {
      for (const name of ['pathLength', 'stroke-dasharray', 'stroke-dashoffset']) p.removeAttribute(name);
      p.style.visibility = '';
    }
    onStep(1);
    onEnd();
  }

  function start() {
    clearTimeout(timer);
    map.off('moveend', start);
    onStart();
    line.parentNode.append(head);
    for (const p of lines) p.style.visibility = '';
    let began = null;
    const step = (now) => {
      began ??= now;
      const t = Math.min(1, (now - began) / DRAW_MS);
      const done = t * t * (3 - 2 * t); // slow at both ends
      for (const p of lines) p.setAttribute('stroke-dashoffset', String(1 - done));
      const at = line.getPointAtLength(line.getTotalLength() * done);
      head.setAttribute('cx', at.x);
      head.setAttribute('cy', at.y);
      onStep(done);
      if (t < 1) frame = requestAnimationFrame(step);
      else end();
    };
    frame = requestAnimationFrame(step);
  }

  const timer = setTimeout(start, FLIGHT_MS);
  map.on('moveend', start);
  return end;
}
