import { useEffect, useState } from 'react';
import { fetchSights } from '@/services/places.service.js';

export const MAX_QUERIES = 6; // "Mathura, Vrindavan" are two searches at once
const PAUSE_MS = 600;

/** Looks up what is typed in "Add a stop". Returns { groups: [{ query, places, error }], loading, clear }. */
export function useStopSearch(text) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);

  // Search as you type: when you pause for a moment, the places are looked up. No Find button needed.
  useEffect(() => {
    const queries = text.split(',').map((q) => q.trim()).filter(Boolean).slice(0, MAX_QUERIES);
    if (!queries.length) {
      setLoading(false);
      setGroups([]);
      return undefined;
    }
    let cancelled = false; // an older search must not overwrite a newer one
    const timer = setTimeout(async () => {
      setLoading(true);
      const results = await Promise.all(
        queries.map(async (query) => {
          try {
            return { query, places: await fetchSights(query), error: null };
          } catch (err) {
            return { query, places: [], error: err.message };
          }
        })
      );
      if (!cancelled) {
        setGroups(results);
        setLoading(false);
      }
    }, PAUSE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text]);

  return { groups, loading, clear: () => setGroups([]) };
}
