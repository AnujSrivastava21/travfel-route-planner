import { useEffect } from 'react';
import L from 'leaflet';
import { arcPoints } from '@/shared/lib/arc.js';
import { canAnimate } from './drawRoute.js';
import { flyPlane } from './flyPlane.js';
import './ride.css';

/**
 * The train or flight on the big map: a straight dashed line for the train, and a curve with a plane that flies along it once.
 *   main        : from useJourney.js, or null when the trip is by road
 *   flyUntilRef : when the map stands still. The plane starts after that
 */
export function useRide({ mapRef, from, main, flyUntilRef }) {
  const [start, end] = [main?.from, main?.to];
  const key = main && from ? [main.mode, from.lat, from.lng, start.lat, start.lng, end.lat, end.lng].join() : null;

  useEffect(() => {
    if (!key) return undefined;
    const map = mapRef.current;
    const layer = L.layerGroup().addTo(map);
    const [city, a, b] = [from, start, end].map((p) => [p.lat, p.lng]);
    const line = (points) => L.polyline(points, { className: 'ride-line', interactive: false }).addTo(layer).bringToBack();
    let stop = () => {};
    if (main.mode === 'flight') {
      line([city, a]);
      const curve = arcPoints(a, b);
      const drawn = line(curve);
      if (canAnimate()) stop = flyPlane({ map, layer, line: drawn, curve, ground: arcPoints(a, b, { height: 0 }), wait: Math.max(0, flyUntilRef.current - performance.now()) });
    } else line([city, a, b]);
    return () => {
      stop();
      layer.remove();
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}
