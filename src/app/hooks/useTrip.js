import { useEffect, useMemo, useRef, useState } from 'react';
import { lookupPlace } from '@/services/places.service.js';
import { isPhone } from '@/config/screen.js';
import { STORAGE } from '@/config/storageKeys.js';
import { cityKey, famousIn } from '@/data/famousPlaces.js';
import { openClock, stayOf, tripTimes } from '@/features/clock/tripClock.js';
import { locateFamous } from '@/features/famous-places/loadFamous.js';
import { useFamous } from '@/features/famous-places/useFamous.js';
import { planKey } from '@/features/recent-plans/recentPlans.js';
import { insertStop } from '@/features/trip/insertStop.js';
import { useI18n } from '@/i18n/I18n.jsx';
import { tap } from '@/shared/lib/feedback.js';
import { haversineKm } from '@/shared/lib/geo.js';
import { isSameCity, placeId } from '@/shared/lib/place.js';
import { hasTrip, readTrip, tripLink } from '@/shared/lib/shareTrip.js';
import { load } from '@/shared/lib/storage.js';
import { useRoad } from './useRoad.js';

const NO_LOCAL = { from: [], to: [] };
const isSame = (a, b) => (a && b ? placeId(a) === placeId(b) : a === b);

/**
 * The trip: From, To, the stops between them, the places to visit in each city, and the road.
 * Everything that changes the trip is here; the components only show it and call these functions.
 *   recent        : the saved trips (useRecentPlans). Search saves the trip there.
 *   rememberPlace : keeps a place as a suggestion for the search boxes
 */
export function useTrip({ recent, rememberPlace, showToast }) {
  const { t } = useI18n();
  // The search always starts empty: no From, To, stops or road route are kept between visits.
  const [fromText, setFromText] = useState('');
  const [toText, setToText] = useState('');
  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  // Local places attached to the From and To rows (stops keep theirs on the stop itself).
  const [endLocal, setEndLocal] = useState(NO_LOCAL);
  // The From/To the last Search (or Recent plan) was for. The route shows only while From and To still match it.
  const [searchedPair, setSearchedPair] = useState(null);
  // The searchedPair that came from a shared link. While it is the current one, the trip is only being viewed:
  // nothing is written to Recent plans until the user presses Save.
  const [sharedPair, setSharedPair] = useState(null);
  const viewingShared = Boolean(sharedPair) && searchedPair === sharedPair;
  // Phones only: the search card is open over a route that is already showing (see SearchCard.css).
  const [changingTrip, setChangingTrip] = useState(false);
  const [stops, setStops] = useState([]); // stops in route order: From → stops → To
  const [clock, setClock] = useState(() => openClock()); // when you leave, and how long you stay at each stop (tripClock.js)
  // Famous places picked for the To city before Search. Search moves them into the trip.
  const [picks, setPicks] = useState({ key: null, list: [] });
  const [feedbackOn] = useState(() => load(STORAGE.feedback, false));
  const pending = useRef({}); // { from, to }: a place that is being looked up right now, as { text, finding }
  const latest = useRef({}); // the newest values, for code that goes on after waiting for the server
  // From and To may not be the same city: the search card says so, and there is no road and no Search until one is changed.
  const sameCity = isSameCity({ place: from, text: fromText }, { place: to, text: toText });
  const { road, loading: roadLoading, error: roadError } = useRoad({ from, to: sameCity ? null : to, stops, showToast });

  /* ----- Search, and the trips that are opened ----- */

  // Pressing Search looks up any typed From or To that was not picked yet, shows the route and its stops box,
  // and saves the route (From, To and its stops) to Recent plans.
  async function searchRoute() {
    const fromName = fromText.trim();
    const toName = toText.trim();
    if (!(from || fromName) || !(to || toName) || sameCity) return;
    // A city that was just picked from the list may still be on its way.
    const find = (which, name) => (pending.current[which]?.text === name ? pending.current[which].finding : lookupPlace(name));
    try {
      const f = from || (await find('from', fromName));
      const toPlace = to || (await find('to', toName));
      if (!from) {
        rememberPlace(f);
        setFrom(f);
        setFromText(f.name);
      }
      if (!to) {
        rememberPlace(toPlace);
        setTo(toPlace);
        setToText(toPlace.name);
      }
      // Two different texts can be one city (Bombay and Mumbai): the search card now shows the message.
      if (isSameCity({ place: f }, { place: toPlace })) return;
      // Stops and local places belong to the trip that was searched. A different trip starts with the ones
      // saved for it in Recent plans, or empty when it was never saved.
      const sameTrip = Boolean(searchedPair) && planKey(searchedPair) === planKey({ from: f, to: toPlace });
      const saved = recent.find(planKey({ from: f, to: toPlace }));
      const routeStops = sameTrip ? stops : saved?.stops || [];
      let routeLocal = sameTrip ? endLocal : saved?.endLocal || NO_LOCAL;
      const picked = latest.current.picks;
      if (picked.key === cityKey(toPlace.name) && picked.list.length) {
        const known = new Set(routeLocal.to.map((p) => p.id));
        routeLocal = { ...routeLocal, to: [...routeLocal.to, ...picked.list.filter((p) => !known.has(p.id))] };
      }
      setPicks({ key: null, list: [] });
      setEndLocal(routeLocal);
      const routeClock = sameTrip ? clock : openClock(saved?.clock);
      setClock(routeClock);
      if (!sameTrip) setStops(routeStops);
      const pair = { from: f, to: toPlace };
      setSearchedPair(pair);
      setChangingTrip(false);
      if (viewingShared && sameTrip) {
        setSharedPair(pair); // still only viewing: Search must not replace the user's own saved trip
        return;
      }
      recent.add({ ...pair, stops: routeStops, endLocal: routeLocal, clock: routeClock });
    } catch (err) {
      showToast(`Could not find a place: ${err.message}`);
    }
  }

  // The Save button on a shared trip. After this it is the user's own trip.
  function saveShared() {
    const pair = { from, to };
    if (recent.add({ ...pair, stops, endLocal, clock })) setSearchedPair(pair);
  }

  // Open the trip in a shared link, when the app starts or when a link is opened in a tab that has the app.
  useEffect(() => {
    function openLink() {
      if (!hasTrip(window.location.hash)) return;
      const trip = readTrip(window.location.hash);
      if (!trip || isSameCity({ place: trip.from }, { place: trip.to })) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        showToast(t('linkBad'));
        return;
      }
      const pair = { from: trip.from, to: trip.to };
      setFrom(trip.from);
      setTo(trip.to);
      setFromText(trip.from.name);
      setToText(trip.to.name);
      setStops(trip.stops);
      setEndLocal(trip.endLocal);
      setClock(openClock(trip.clock));
      setSearchedPair(pair);
      setSharedPair(pair);
      setChangingTrip(false);
    }
    openLink();
    window.addEventListener('hashchange', openLink);
    return () => window.removeEventListener('hashchange', openLink);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Once the shared trip is saved or left, its link goes out of the address, so a refresh does not bring it back.
  useEffect(() => {
    if (!sharedPair || viewingShared) return;
    setSharedPair(null);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, [sharedPair, viewingShared]);

  // Open a recent plan: its From, To and stops come back, with the places attached to them.
  function openPlan(plan) {
    setFrom(plan.from);
    setTo(plan.to);
    setStops(plan.stops);
    setEndLocal(plan.endLocal || NO_LOCAL);
    setClock(openClock(plan.clock));
    setFromText(plan.from.name);
    setToText(plan.to.name);
    setSearchedPair({ from: plan.from, to: plan.to });
    setChangingTrip(false);
    showToast(`Opened ${plan.from.name} → ${plan.to.name}`);
  }

  // A click on the app name: empty boxes and an empty map. The trip stays in Recent plans.
  function newTrip() {
    setFrom(null);
    setTo(null);
    setFromText('');
    setToText('');
    setStops([]);
    setEndLocal(NO_LOCAL);
    setSearchedPair(null);
    setChangingTrip(false);
  }

  /* ----- From and To ----- */

  // Use a place as From or To. The stops stay only if it is the same place the current trip was searched with.
  function choosePlace(which, place) {
    if (which === 'from') setFrom(place);
    else setTo(place);
    if (!searchedPair || !isSame(searchedPair[which], place)) {
      setStops([]);
      setSearchedPair(null);
    }
  }

  // Typing over a chosen place un-chooses it, so Search looks up the new text and never uses the old place.
  function typePlace(which, text) {
    const chosen = which === 'from' ? from : to;
    if (which === 'from') setFromText(text);
    else setToText(text);
    if (chosen && chosen.name.toLowerCase() !== text.trim().toLowerCase()) {
      if (which === 'from') setFrom(null);
      else setTo(null);
    }
  }

  // Find any real place in India and use it as From or To.
  // city: { id, name, state } when it was picked from the list. Its id says exactly which city is meant.
  async function findPlace(text, which, city = null) {
    const finding = lookupPlace(text, city?.id).then((found) => (city ? { ...found, name: city.name, address: city.state } : found));
    const mine = { text, finding };
    pending.current[which] = mine;
    try {
      const place = await finding;
      rememberPlace(place);
      if (latest.current.boxes[which].trim() !== text) return; // the box was changed while waiting
      choosePlace(which, place);
      if (which === 'from') setFromText(place.name);
      else setToText(place.name);
      if (!city) showToast(`Found ${place.name}`);
    } catch (err) {
      showToast(`Could not find "${text}": ${err.message}. Live search must be running.`);
    } finally {
      if (pending.current[which] === mine) delete pending.current[which];
    }
  }

  function swap() {
    setFrom(to);
    setTo(from);
    setFromText(toText);
    setToText(fromText);
    setStops([]);
    setSearchedPair(null);
    showToast('Swapped From and To');
  }

  /* ----- The clock ----- */

  const setLeave = (leave) => setClock((c) => ({ ...c, leave }));
  const setStay = (stopId, stay) => setClock((c) => ({ ...c, stays: { ...c.stays, [stopId]: stay } }));

  /* ----- Stops, and places to visit in a city ----- */

  // Add a stop where it adds the least distance between From and To.
  function addStop(place) {
    if (!from || !to) {
      showToast('Choose From and To first.');
      return;
    }
    const stop = { ...place, id: placeId(place) };
    if (stops.some((s) => s.id === stop.id)) return;
    setStops((list) => insertStop(list, stop, from, to));
    if (feedbackOn) tap();
  }

  function removeStop(id) {
    setStops((list) => list.filter((s) => s.id !== id));
  }

  // A local place (a shop, a sight) is attached to the nearest row by its coordinates, and listed under it.
  // With rowKey ('from', 'to' or a stop's id) it is attached to that row instead.
  function addLocal(place, rowKey = null) {
    if (!rowKey && !stops.length) return addStop(place);
    const id = placeId(place);
    // Candidate rows: From, each stop, and To. The place goes to the one whose coordinates are closest.
    const rows = [
      { key: 'from', point: from },
      ...stops.map((s) => ({ key: s.id, point: s })),
      { key: 'to', point: to },
    ].filter((r) => r.point);
    const nearest = rows.find((r) => r.key === rowKey) || rows.reduce((best, r) => (haversineKm(r.point, place) < haversineKm(best.point, place) ? r : best));
    const withoutDup = (list) => list.filter((l) => l.id !== id);
    if (nearest.key === 'from' || nearest.key === 'to') {
      const key = nearest.key;
      setEndLocal((e) => ({ ...e, [key]: [...withoutDup(e[key]), { ...place, id }] }));
    } else {
      setStops((list) =>
        list.map((s) =>
          s.id === nearest.key ? { ...s, local: [...withoutDup(s.local || []), { ...place, id }] } : s
        )
      );
    }
    if (feedbackOn) tap();
  }

  // rowKey: 'from', 'to', or a stop's id.
  function removeLocal(rowKey, localId) {
    if (rowKey === 'from' || rowKey === 'to') {
      setEndLocal((e) => ({ ...e, [rowKey]: e[rowKey].filter((l) => l.id !== localId) }));
      return;
    }
    setStops((list) =>
      list.map((s) => (s.id === rowKey ? { ...s, local: (s.local || []).filter((l) => l.id !== localId) } : s))
    );
  }

  // The route is drawn and listed only after Search (or Open from Recent plans), not as soon as From and To are picked.
  const shown = Boolean(from && to && !sameCity && searchedPair && searchedPair.from === from && searchedPair.to === to);

  /* ----- Famous places of the To city, picked in the search card (phones) ----- */

  // The famous places card. A city from our own list shows as soon as its name is typed.
  const famousCity = to?.name || (famousIn(toText) ? toText.trim() : null);
  // Only on phones, where the search card has the width of the screen while no trip is open or the trip is being changed. Beside the
  // map the card stays small, and the arrow of a city in the trip card lists its places.
  const famousRoom = (changingTrip || !shown) && isPhone();
  const famous = useFamous(famousCity, Boolean(famousCity) && famousRoom);
  const famousOpen = famousRoom && famous.items.length > 0;
  const famousPicked = shown ? endLocal.to : picks.key === famous.key ? picks.list : [];
  latest.current = { boxes: { from: fromText, to: toText }, picks, shown, famousKey: famous.key };

  async function toggleFamous(item) {
    const has = famousPicked.find((p) => p.name === item.name);
    if (has) {
      if (shown) removeLocal('to', has.id);
      else setPicks((p) => ({ ...p, list: p.list.filter((x) => x.id !== has.id) }));
      return;
    }
    const { key } = famous;
    let place;
    try {
      const found = await locateFamous(item, to || { name: famousCity });
      place = { name: item.name, address: found.address, lat: found.lat, lng: found.lng };
      place.id = placeId(place);
    } catch {
      showToast(t('famousFail', { place: item.name }));
      return;
    }
    if (latest.current.famousKey !== key) return; // the city was changed while waiting
    if (latest.current.shown) setEndLocal((e) => ({ ...e, to: [...e.to.filter((p) => p.id !== place.id), place] }));
    else setPicks((p) => ({ key, list: [...(p.key === key ? p.list : []), place] }));
    if (feedbackOn) tap();
  }

  const tripKey = shown ? planKey(searchedPair) : null;
  // The road on screen belongs to another trip until the new one has come.
  const freshRoad = road?.points?.[0] === from && road.points[road.points.length - 1] === to ? road : null;

  const times = useMemo(() => (freshRoad ? tripTimes(clock, stops, freshRoad) : null), [clock, stops, freshRoad]);

  /* ----- The saved copy of the trip ----- */

  // It is kept up to date when stops or places change after Search.
  useEffect(() => {
    if (shown && !viewingShared) recent.update(planKey(searchedPair), { stops, endLocal, clock });
  }, [shown, viewingShared, searchedPair, stops, endLocal, clock]); // eslint-disable-line react-hooks/exhaustive-deps

  // A stop or place was added to a saved trip: Recent plans shows a tick.
  const placeCount = [stops, endLocal.from, endLocal.to, ...stops.map((s) => s.local || [])].reduce((n, list) => n + list.length, 0);
  const counted = useRef({ key: null, n: 0 });
  useEffect(() => {
    const before = counted.current;
    counted.current = { key: tripKey, n: placeCount };
    const isSaved = tripKey && !viewingShared && recent.find(tripKey);
    if (isSaved && before.key === tripKey && placeCount > before.n) recent.showTick();
  }, [tripKey, placeCount]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    // The search boxes
    from, to, fromText, toText, typePlace, choosePlace, findPlace, swap, sameCity,
    canSearch: Boolean((from || fromText.trim()) && (to || toText.trim())),
    search: searchRoute, newTrip, openPlan,
    city: to?.name || (famousIn(toText) ? toText.trim() : ''), // the place in the To box, for the picture
    changingTrip, setChangingTrip,
    // The trip on screen
    shown, tripKey, stops, endLocal,
    addStop, removeStop, addLocal, removeLocal,
    getLink: () => tripLink({ from, to, stops, endLocal, clock: { leave: clock.leave, stays: stops.map((s) => stayOf(clock, s)) } }),
    clock, times, setLeave, setStay,
    // The road
    road, freshRoad, roadLoading, roadError, waiting: roadLoading && !freshRoad,
    // A trip from a shared link
    viewingShared, saveShared, replacesSaved: viewingShared && Boolean(recent.find(planKey(searchedPair))),
    // Famous places of the To city
    famous: { open: famousOpen, key: famous.key, city: famousCity, items: famous.items, isAdded: (item) => famousPicked.some((p) => p.name === item.name), toggle: toggleFamous },
  };
}
