import { useEffect, useMemo, useState } from 'react';
import { STORAGE } from '@/config/storageKeys.js';
import { load, save } from '@/shared/lib/storage.js';
import { FIRST_VISIT, REACH_MODES } from './reachModes.js';

const NONE = [];

function savedModes() {
  const saved = load(STORAGE.reach, FIRST_VISIT);
  return Array.isArray(saved) ? saved : FIRST_VISIT;
}

/**
 * "Show nearest": which boxes are ticked, and what is found for From and To. The choice is remembered for the next visit.
 *   road, path : the road of the trip and its [lat, lng] points. In the hills the places are looked for along it
 *   ready      : the road has come, or there is none. Before that nothing is shown, so no wrong name flashes up
 * Returns
 *   on     : the ticked modes, e.g. ['train', 'bus']
 *   groups : [{ mode, from, to }] for the ticked modes. from and to are places of findNearest.js, or null
 */
export function useReach({ from, to, road, path, ready }) {
  const [on, setOn] = useState(savedModes);
  const [find, setFind] = useState(null); // findNearest, loaded with the lists when it is needed first
  const needed = Boolean(ready && from && to && on.length);

  useEffect(() => {
    if (!needed || find) return;
    import('./findNearest.js').then((file) => setFind(() => file.findNearest)).catch(() => setFind(() => () => ({}))); // offline: the boxes stay, without places
  }, [needed, find]);

  const both = useMemo(() => {
    if (!needed || !find) return null;
    const km = road?.distance;
    return { from: find(from, { path, km }), to: find(to, { path: [...path].reverse(), km }) };
  }, [needed, find, from, to, road, path]);
  const groups = useMemo(
    () => (both ? REACH_MODES.filter(({ id }) => on.includes(id)).map(({ id }) => ({ mode: id, from: both.from[id], to: both.to[id] })) : NONE),
    [both, on],
  );

  function toggle(mode) {
    const next = on.includes(mode) ? on.filter((m) => m !== mode) : [...on, mode];
    setOn(next);
    save(STORAGE.reach, next);
  }

  return { on, toggle, groups };
}
