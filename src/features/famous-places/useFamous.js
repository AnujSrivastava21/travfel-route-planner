import { useEffect, useState } from 'react';
import { cityKey } from '@/data/famousPlaces.js';
import { loadFamous } from './loadFamous.js';

/**
 * The famous places of the city in the To box: [{ name, kind }]. Empty while loading, and when nothing is known.
 * search is false until the city is a real place: a half-typed name must not cost a Google search.
 */
export function useFamous(cityName, search) {
  const [found, setFound] = useState({ key: null, items: [] });
  const key = cityName ? cityKey(cityName) : null;

  useEffect(() => {
    if (!key || !search) return undefined;
    let cancelled = false;
    loadFamous(cityName)
      .then((items) => !cancelled && setFound({ key, items }))
      .catch(() => {}); // an extra: without it the app works as before
    return () => {
      cancelled = true;
    };
  }, [key, search]); // eslint-disable-line react-hooks/exhaustive-deps

  return { key, items: found.key === key ? found.items : [] };
}
