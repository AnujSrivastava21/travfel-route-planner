import { useEffect, useState } from 'react';
import { fetchCities } from '@/services/places.service.js';

const PAUSE_MS = 400; // Google is asked only after a short pause in the typing…
const GIVE_UP_MS = 6000; // no answer after this time counts as failed
const MIN_LETTERS = 2;
const answers = new Map(); // …and never twice for the same letters

const NOTHING = { cities: [], state: 'idle' };

/**
 * The cities that begin with what is typed in From or To. An empty text means: do not search.
 * Returns { cities: [{ id, name, state }], state }. state is 'idle', 'loading', 'done' or 'failed'.
 */
export function useCitySearch(text) {
  const [result, setResult] = useState(NOTHING);
  const query = text.trim().toLowerCase();

  useEffect(() => {
    if (query.length < MIN_LETTERS) {
      setResult(NOTHING);
      return undefined;
    }
    if (answers.has(query)) {
      setResult({ cities: answers.get(query), state: 'done' });
      return undefined;
    }
    let cancelled = false; // an older search must not overwrite a newer one
    setResult({ cities: [], state: 'loading' });
    const failed = () => !cancelled && setResult({ cities: [], state: 'failed' }); // the list then offers "Look up" instead
    const giveUp = setTimeout(failed, GIVE_UP_MS);
    const timer = setTimeout(async () => {
      try {
        const cities = await fetchCities(query);
        answers.set(query, cities);
        if (!cancelled) setResult({ cities, state: 'done' });
      } catch {
        failed();
      } finally {
        clearTimeout(giveUp);
      }
    }, PAUSE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearTimeout(giveUp);
    };
  }, [query]);

  return result;
}
