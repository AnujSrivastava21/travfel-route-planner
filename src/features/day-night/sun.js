import { INDIA } from '../clock/tripClock.js';

const RAD = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12); // the day astronomers count from
const HORIZON = -0.833; // degrees. At sunset the top edge of the sun touches the horizon

/** How high the sun stands, in degrees: 90 is overhead, below 0 is under the horizon. ms is India time (tripClock.js). */
export function sunHeight(ms, lat, lng) {
  const days = (ms - INDIA - J2000) / 86_400_000;
  const g = (357.529 + 0.98560028 * days) * RAD;
  const along = (280.459 + 0.98564736 * days + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = 23.439 * RAD;
  const right = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along));
  const up = Math.asin(Math.sin(tilt) * Math.sin(along));
  const turn = (18.697374558 + 24.06570982441908 * days) * 15 * RAD + lng * RAD - right; // how far the earth has turned
  return Math.asin(Math.sin(lat * RAD) * Math.sin(up) + Math.cos(lat * RAD) * Math.cos(up) * Math.cos(turn)) / RAD;
}

/** After sunset and before sunrise. */
export const isDark = (ms, lat, lng) => sunHeight(ms, lat, lng) < HORIZON;
