import { useState } from 'react';
import { STORAGE } from '@/config/storageKeys.js';
import { load, save } from '@/shared/lib/storage.js';
import { tidyPlaces } from './tidyPlaces.js';

const KEEP = 30;

/** Places the user has looked up (any place in India): the suggestions in the search boxes. */
export function useKnownPlaces() {
  const [places, setPlaces] = useState(() => tidyPlaces(load(STORAGE.places, [])));

  // The newest first.
  function rememberPlace(place) {
    const next = [place, ...places.filter((p) => p.name !== place.name)].slice(0, KEEP);
    setPlaces(next);
    save(STORAGE.places, next);
  }

  return { places, rememberPlace };
}
