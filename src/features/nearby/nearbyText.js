import { fmtKm } from '@/shared/lib/format.js';

/** Where a place is, from the city nearest to it by road: "8 km before Banda", "12 km after Banda", "In Banda". */
export function nearbyText(t, place) {
  const km = Math.round(Math.abs(place.refKm));
  const where = km === 0 ? t('nearIn', { place: place.ref }) : t(place.refKm < 0 ? 'nearBefore' : 'nearAfter', { km: fmtKm(km), place: place.ref });
  // Said only when it matters: most places are right on the road.
  return place.offKm < 0.5 ? where : `${where} · ${t('nearOff', { km: fmtKm(place.offKm) })}`;
}
