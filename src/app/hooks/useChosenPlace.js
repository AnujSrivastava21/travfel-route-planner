import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/I18n.jsx';
import { placeId, samePlace } from '@/shared/lib/place.js';

/**
 * The petrol pump, restaurant, hotel or charger that was chosen in the list, on the trip line or on the map (focus),
 * and how far the trip panel is pulled up on phones (sheet), because the two move together.
 *   nearby : the places along the road (useNearby)
 */
export function useChosenPlace({ tripKey, nearby, stops, removeStop, showToast }) {
  const { t } = useI18n();
  const [focus, setFocus] = useState(null);
  const [sheet, setSheet] = useState('half'); // 'small', 'half' or 'full'
  const openKind = nearby.kind;

  useEffect(() => {
    setFocus(null);
    setSheet('half');
  }, [tripKey]);

  // Show one petrol pump, restaurant, hotel or charger on the map. On phones the panel makes room for the map.
  // A second click puts it away again.
  function showPlace(place) {
    if (focus && samePlace(place, focus)) {
      setFocus(null);
      return;
    }
    nearby.show(place.kind);
    setSheet((s) => (s === 'full' ? 'half' : s));
    setFocus({ ...nearby.line?.added.find((p) => samePlace(p, place)), ...place }); // with its distance, when it is on the trip
  }

  // The cross on a label of the trip line. A place that was added leaves the trip too.
  function closePlace(place) {
    if (samePlace(place, focus)) setFocus(null);
    const id = placeId(place);
    if (!stops.some((s) => s.id === id)) return;
    removeStop(id);
    showToast(t('stopRemoved', { place: place.name }));
  }

  // A click anywhere else on the screen closes the open list and the chosen place. Added places stay in the trip.
  useEffect(() => {
    if (!openKind && !focus) return undefined;
    let down = null;
    const onDown = (e) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const close = () => {
      setFocus(null);
      nearby.close();
    };
    const onClick = (e) => {
      const moved = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6; // the map was dragged
      const strip = e.target.closest('.strip');
      const inside = strip ? e.target.closest('button') : e.target.closest('.results-wrap, .near-pin, .strip-place, .leaflet-popup, .leaflet-control, dialog') || !e.target.isConnected;
      if (!moved && !inside) close();
    };
    const onKey = (e) => e.key === 'Escape' && !document.querySelector('dialog[open], .stops-modal') && close();
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [openKind, focus]); // eslint-disable-line react-hooks/exhaustive-deps

  // Petrol, Food, Hotels or EV was pressed: another list, so nothing is chosen in it yet.
  function toggleKind(kind) {
    setFocus(null);
    nearby.toggle(kind);
  }

  return { focus, showPlace, closePlace, toggleKind, sheet, setSheet };
}
