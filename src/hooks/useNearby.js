import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchAlong } from '../services/routeApi.js';
import { decodePolyline } from '../utils/polyline.js';
import { placesAlong, routeParts } from '../utils/alongRoute.js';

const NOTHING = { kind: null, loading: false, places: [], error: null, partial: false };

/**
 * Petrol pumps, food, hotels or EV chargers along the road. Nothing is searched until toggle(kind) is called,
 * because each search is paid. The results stay while stops are added or removed, and go when the trip changes.
 */
export function useNearby({ road, tripKey }) {
  const [found, setFound] = useState(NOTHING);
  const latest = useRef(0); // an older search must not overwrite a newer one

  useEffect(() => {
    latest.current += 1;
    setFound(NOTHING);
  }, [tripKey]);

  const path = useMemo(() => (road?.encodedPath ? decodePolyline(road.encodedPath) : []), [road?.encodedPath]);
  const { items, sections } = useMemo(() => placesAlong(found.places, path, road || {}), [found.places, path, road]);

  async function toggle(kind) {
    latest.current += 1;
    const mine = latest.current;
    if (found.kind === kind) {
      setFound(NOTHING);
      return;
    }
    setFound({ ...NOTHING, kind, loading: true });
    const results = await Promise.allSettled(routeParts(path).map((line) => fetchAlong(kind, line)));
    if (mine !== latest.current) return;
    const failed = results.filter((r) => r.status === 'rejected');
    setFound({
      kind,
      loading: false,
      places: results.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])),
      error: failed.length && failed.length === results.length ? failed[0].reason.message : null,
      partial: failed.length > 0 && failed.length < results.length,
    });
  }

  return { ...found, items, sections, toggle, ready: path.length > 1 };
}
