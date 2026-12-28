/** The caches of the API: how long each kind of answer is kept, and how many. */
import { createCache } from './createCache.js';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

// Live routes change through the day; places and stations hardly change.
export const routeCache = createCache({ max: 300, ttlMs: 10 * MINUTE });
export const placeCache = createCache({ max: 2000, ttlMs: 7 * DAY });
export const cityCache = createCache({ max: 2000, ttlMs: DAY });
export const stationCache = createCache({ max: 1000, ttlMs: 7 * DAY });
export const sightCache = createCache({ max: 500, ttlMs: 7 * DAY });
export const alongCache = createCache({ max: 500, ttlMs: DAY });

/** Coordinates to 3 decimals (about 100 m), so nearby taps share one cache entry. */
export const coordKey = (lat, lng) => `${lat.toFixed(3)},${lng.toFixed(3)}`;
