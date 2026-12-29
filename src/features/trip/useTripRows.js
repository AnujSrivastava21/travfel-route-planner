import { useMemo } from 'react';
import { haversineKm } from '@/shared/lib/geo.js';
import { fmtDur, fmtKm } from '@/shared/lib/format.js';

/**
 * The trip as rows, in driving order: From, the stops, To. Each row is
 * { key: 'from' | 'to' | the stop's id, point, stop, isFrom, isTo, number, locals, leg, legKm, time }.
 *   locals : the places to visit that are attached to it
 *   leg    : "57 km · 1h 5m" to the next row, or null for the last one. Straight-line km while there is no road.
 *   legKm  : the same without the time, and minutes the time alone
 *   time   : { arrive, leave, stay } at this place (tripClock.js), or null while there is no road
 */
export function useTripRows({ from, to, stops, endLocal, road, times }) {
  return useMemo(() => {
    const points = [from, ...stops, to];
    const legs = road?.legs?.length === points.length - 1 ? road.legs : null;
    return points.map((point, i) => {
      const isFrom = i === 0;
      const isTo = i === points.length - 1;
      const stop = isFrom || isTo ? null : stops[i - 1];
      const legKm = isTo ? null : `${fmtKm(legs ? legs[i].distance : haversineKm(point, points[i + 1]))}${legs ? '' : ' (straight)'}`;
      return {
        key: isFrom ? 'from' : isTo ? 'to' : stop.id,
        point,
        stop,
        isFrom,
        isTo,
        number: i,
        locals: isFrom ? endLocal.from : isTo ? endLocal.to : stop.local || [],
        time: times?.[i] || null,
        legKm,
        minutes: legKm && legs ? legs[i].duration : null,
        leg: legKm && legs ? `${legKm} · ${fmtDur(legs[i].duration)}` : legKm,
      };
    });
  }, [from, to, stops, endLocal, road, times]);
}
