/**
 * Settings of the server, read from environment variables (see .env.example).
 * Set them in .env on your computer, and in the Vercel project settings when deployed.
 * This is the only file that reads process.env.
 */
const env = process.env;

const MAPS_KEY = env.GOOGLE_MAPS_API_KEY || env.GOOGLE_GEOCODING_API_KEY || env.GOOGLE_ROUTES_API_KEY || env.GOOGLE_DIRECTIONS_API_KEY || '';

/** Which key serves which feature. Empty means the feature is not configured. */
export const KEYS = {
  geocode: MAPS_KEY,
  routes: env.GOOGLE_ROUTES_API_KEY || env.GOOGLE_DIRECTIONS_API_KEY || MAPS_KEY,
  places: env.PLACES_API_KEY || env.PLACES_API || MAPS_KEY,
  translate: env.TRANSLATE_API_KEY || MAPS_KEY,
};

/** Port of the local server. The Vite proxy in vite.config.js must point to the same port. */
export const PORT = Number(env.PORT) || 8787;

/** Requests a minute that one client may make. */
export const RATE_LIMIT_PER_MIN = Number(env.RATE_LIMIT_PER_MIN) || 60;

/** Google gives no fare for most Indian bus routes, so bus fares are estimated as distance × this rate (₹ per km). */
export const BUS_FARE_PER_KM = Number(env.BUS_FARE_PER_KM) || 1.2;
