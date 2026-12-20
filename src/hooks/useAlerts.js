import { useEffect } from 'react';
import { msUntilClock } from '../utils/time.js';
import { haversineKm } from '../utils/geo.js';

const LEAD_MS = 30 * 60 * 1000; // remind 30 minutes before departure

/**
 * Departure reminder.
 * Calls onFire('reminder') 30 minutes before departAt, or onFire('soon') right away
 * if departure is already less than 30 minutes away. Timers last while the page is open.
 */
export function useDepartureReminder({ departAt, enabled, onFire }) {
  useEffect(() => {
    if (!enabled || !departAt) return undefined;
    const untilDeparture = msUntilClock(departAt);
    if (untilDeparture <= LEAD_MS) {
      onFire(untilDeparture < 60000 ? 'now' : 'soon');
      return undefined;
    }
    const timer = setTimeout(() => onFire('reminder'), untilDeparture - LEAD_MS);
    return () => clearTimeout(timer);
    // onFire is a fresh function each render; we only want to re-schedule when the time changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departAt, enabled]);
}

/**
 * Near-transfer alert.
 * Watches the user's position and calls onNear(km) once when they are within radiusKm
 * of the target (the transfer station). Needs location permission; onError explains why not.
 */
export function useNearStation({ target, enabled, radiusKm = 2, onNear, onError }) {
  const lat = target?.lat;
  const lng = target?.lng;
  useEffect(() => {
    if (!enabled || lat === undefined) return undefined;
    if (!navigator.geolocation) {
      onError?.('Location is not available in this browser.');
      return undefined;
    }
    let fired = false;
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const km = haversineKm(here, { lat, lng });
        if (km <= radiusKm && !fired) {
          fired = true;
          onNear?.(km);
        }
      },
      () => onError?.('Could not read your location. Allow location access to use this alert.'),
      { enableHighAccuracy: false, maximumAge: 60000 }
    );
    return () => navigator.geolocation.clearWatch(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, enabled]);
}
