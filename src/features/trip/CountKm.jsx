import { useEffect, useRef, useState } from 'react';
import { wantsCalm } from '@/config/screen.js';
import { fmtKm } from '@/shared/lib/format.js';

/** The distance of a new trip counts up to its value. */
export default function CountKm({ km }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (wantsCalm()) {
      setShown(km);
      return undefined;
    }
    const first = from.current;
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = Math.min(1, Math.max(0, now - began) / 700);
      from.current = first + (km - first) * (1 - (1 - part) ** 3);
      setShown(from.current);
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [km]);
  return fmtKm(shown === km ? km : Math.round(shown));
}
