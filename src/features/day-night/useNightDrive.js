import { useMemo } from 'react';
import { nowInIndia, onLine } from '@/features/clock/tripClock.js';
import { betterLeave, nightDrive } from './nightDrive.js';

const TOO_LITTLE = 10; // minutes: less than this is not worth a word

/**
 * The dark part of the trip on screen: { minutes, parts, tip }, or null when it is daylight all the way.
 *   path, line : the road on the map and its km (useNearby.js)
 *   tip        : a better time to leave on the same day, or null
 */
export function useNightDrive({ path, line, clock, stops, road, times }) {
  return useMemo(() => {
    const ready = line && onLine(times, line.pointKms);
    if (!ready) return null;
    const night = nightDrive(path, line, ready);
    if (night.minutes < TOO_LITTLE) return null;
    const darkFor = (other) => nightDrive(path, line, onLine(other, line.pointKms)).minutes;
    return { ...night, tip: betterLeave({ clock, stops, road, now: nowInIndia(), dark: night.minutes, darkFor }) };
  }, [path, line, clock, stops, road, times]);
}
