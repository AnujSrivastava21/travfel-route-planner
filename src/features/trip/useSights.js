import { useState } from 'react';
import { loadFamous } from '@/features/famous-places/loadFamous.js';

/** Famous places near the rows of the trip, loaded when the arrow of a row is opened: { [row key]: { loading, places, error } }. */
export function useSights() {
  const [sights, setSights] = useState({});

  function loadSights(rowKey, cityName) {
    const known = sights[rowKey];
    if (known && !known.error) return; // a failed search is tried again when the arrow is reopened
    const put = (value) => setSights((s) => ({ ...s, [rowKey]: value }));
    put({ loading: true, places: [], error: null });
    loadFamous(cityName)
      .then((places) => put({ loading: false, places, error: null }))
      .catch((err) => put({ loading: false, places: [], error: err.message }));
  }

  return { sights, loadSights };
}
