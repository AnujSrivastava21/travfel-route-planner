import { useEffect, useState } from 'react';
import { wantsCalm } from '@/config/screen.js';

const EVERY_MS = 6000; // how long one photo stays (the headline has its own time: CityTitle.jsx)

/**
 * Goes through a list of photos (or texts), one after the other, and starts again at the end. Returns the photo to show now.
 * It waits while nobody can see it, and while the mouse is over it. People who asked their device for less movement
 * see only the first photo.
 *   photos : must stay the same array while the city is the same
 *   box    : ref of the element that shows them
 *   every  : how long one stays, in milliseconds
 */
export function useSlideshow(photos, box, every = EVERY_MS) {
  const [turn, setTurn] = useState({ photos, n: 0 });

  useEffect(() => {
    setTurn({ photos, n: 0 });
    if (photos.length < 2 || wantsCalm()) return undefined;
    const timer = setInterval(() => {
      const element = box.current;
      const isShown = !document.hidden && element?.offsetParent !== null;
      if (isShown && !element.matches(':hover')) setTurn((now) => ({ photos, n: (now.n + 1) % photos.length }));
    }, every);
    return () => clearInterval(timer);
  }, [photos]); // eslint-disable-line react-hooks/exhaustive-deps

  return turn.photos === photos ? photos[turn.n] : photos[0]; // a new city shows at once
}
