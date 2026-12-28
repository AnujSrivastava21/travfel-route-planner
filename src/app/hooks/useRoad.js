import { useEffect, useState } from 'react';
import { fetchRoad } from '@/services/road.service.js';

/** The driving route through From, the stops and To. Returns { road, loading, error }; error says why there is no road. */
export function useRoad({ from, to, stops, showToast }) {
  const [road, setRoad] = useState(null); // { distance, duration, encodedPath, legs, key, points }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // The road route is fetched whenever From, To or the stops change.
  useEffect(() => {
    if (!from || !to) {
      setRoad(null);
      setError(null);
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    const points = [from, ...stops, to];
    const pointsKey = points.map((p) => `${p.lat},${p.lng}`).join(';');
    setLoading(true);
    fetchRoad(points)
      .then((r) => {
        if (!cancelled) {
          setRoad({ ...r, key: pointsKey, points });
          setError(null);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (!navigator.onLine) {
          // Offline: keep the saved road only if it is for these same points.
          setRoad((prev) => (prev?.key === pointsKey ? prev : null));
          setError('offline');
          return;
        }
        setRoad(null);
        setError(err.message);
        showToast(`Road route failed: ${err.message}. Showing straight lines.`);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [from, to, stops]); // eslint-disable-line react-hooks/exhaustive-deps

  return { road, loading, error };
}
