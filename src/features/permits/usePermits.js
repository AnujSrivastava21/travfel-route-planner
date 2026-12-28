import { useEffect, useMemo, useState } from 'react';
import { findPermits } from './findPermits.js';

const NONE = [];

/** The permits for the trip on screen. The borders are loaded with the first trip, not with the page. */
export function usePermits({ path, road }) {
  const [areas, setAreas] = useState(null);
  const hasRoad = Boolean(road) && path.length > 1;

  useEffect(() => {
    if (!hasRoad || areas) return;
    import('@/data/permitAreas.json').then((file) => setAreas(file.default)).catch(() => {}); // offline: no note, the trip still works
  }, [hasRoad, areas]);

  return useMemo(() => (hasRoad && areas ? findPermits(path, road.points, areas) : NONE), [hasRoad, areas, path, road]);
}
