import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchAlong } from '@/services/places.service.js';
import { decodePolyline } from '@/shared/lib/polyline.js';
import { placesAlong, routeLine, routeParts } from './alongRoute.js';

const NOTHING = { loading: false, error: null, partial: false };

/**
 * Petrol pumps, food, hotels or EV chargers along the road. Nothing is searched until toggle(kind) is called,
 * because each search is paid. Every kind is searched once per trip: its results stay while stops are added or
 * removed, and go when the trip changes. The map and the list show one kind, the trip strip all that were searched.
 */
export function useNearby({ road, tripKey }) {
  const [kind, setKind] = useState(null);
  const [found, setFound] = useState({}); // kind → places
  const [status, setStatus] = useState(NOTHING);
  const latest = useRef(0); // an older search must not overwrite a newer one
  const retry = useRef(new Set()); // kinds whose last search failed

  useEffect(() => {
    latest.current += 1;
    setKind(null);
    setFound({});
    retry.current.clear();
    setStatus(NOTHING);
  }, [tripKey]);

  const path = useMemo(() => (road?.encodedPath ? decodePolyline(road.encodedPath) : []), [road?.encodedPath]);
  const line = useMemo(() => routeLine(path, road), [path, road]);
  const along = useMemo(
    () => Object.fromEntries(Object.entries(found).map(([k, places]) => [k, placesAlong(places, path, road || {})])),
    [found, path, road]
  );
  const strip = useMemo(() => Object.fromEntries(Object.entries(along).map(([k, a]) => [k, a.items])), [along]);
  const { items, sections } = along[kind] || { items: [], sections: [] };

  async function toggle(next) {
    latest.current += 1;
    const mine = latest.current;
    setStatus(NOTHING);
    if (kind === next) {
      setKind(null);
      return;
    }
    setKind(next);
    if (found[next] && !retry.current.has(next)) return;
    setStatus({ ...NOTHING, loading: true });
    const results = await Promise.allSettled(routeParts(path).map((part) => fetchAlong(next, part)));
    if (mine !== latest.current) return;
    const failed = results.filter((r) => r.status === 'rejected');
    // After a search that failed, even in part, the next click on this kind tries again.
    if (failed.length) retry.current.add(next);
    else retry.current.delete(next);
    const places = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
    setFound((all) => ({ ...all, [next]: places }));
    setStatus({
      loading: false,
      error: failed.length && failed.length === results.length ? failed[0].reason.message : null,
      partial: failed.length > 0 && failed.length < results.length,
    });
  }

  // Hides the open list. The results are kept, so opening it again costs nothing.
  function close() {
    latest.current += 1;
    setStatus(NOTHING);
    setKind(null);
  }

  // Shows a kind that was already searched. Used by the trip strip.
  function show(next) {
    if (next === kind || !found[next]) return;
    latest.current += 1;
    setStatus(NOTHING);
    setKind(next);
  }

  return { kind, items, sections, ...status, path, line, strip, toggle, show, close, ready: path.length > 1 };
}
