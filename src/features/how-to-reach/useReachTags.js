import { useEffect } from 'react';
import L from 'leaflet';
import { drawReachTags } from './reachTags.js';
import './CodeChip.css';
import './ReachTags.css';

const STILL_MS = 80; // after the map stops, before the permit labels look for their place (RouteMap.jsx)

/**
 * Shows the ticked stations, airports and bus stands on the map.
 *   ready : the road is drawn. Before that nothing is added, so the map moves smoothly
 */
export function useReachTags({ mapRef, from, to, stops, groups, ready }) {
  useEffect(() => {
    if (!ready || !from || !to || !groups.length) return undefined;
    const map = mapRef.current;
    const layer = L.layerGroup().addTo(map);
    const placesOf = (end) => groups.filter((g) => g[end]).map((g) => ({ mode: g.mode, ...g[end] }));
    const ends = [{ city: from, places: placesOf('from') }, { city: to, places: placesOf('to') }];
    let timer = 0;
    const draw = () => {
      clearTimeout(timer);
      timer = setTimeout(() => drawReachTags(map, layer, ends), STILL_MS);
    };
    draw();
    map.on('moveend resize', draw);
    return () => {
      clearTimeout(timer);
      map.off('moveend resize', draw);
      layer.remove();
    };
  }, [mapRef, from, to, stops, groups, ready]);
}
