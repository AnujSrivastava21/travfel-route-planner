import { useEffect, useRef, useState } from 'react';
import { fetchRoad, lookupPlace } from './services/routeApi.js';
import { load, save } from './utils/storage.js';
import { haversineKm } from './utils/geo.js';
import { hasTrip, readTrip, tripLink } from './utils/shareTrip.js';
import { addRecentPlan, capRecent, MAX_RECENT, placeKey, planKey, pruneRecentPlans, renamePlan, toggleStar, updatePlan } from './utils/recentPlans.js';
import SearchCard from './components/SearchCard.jsx';
import RouteMap from './components/RouteMap.jsx';
import { useNearby } from './hooks/useNearby.js';
import StopsPanel, { placeId } from './components/StopsPanel.jsx';
import FamousPlaces, { useFamous } from './components/FamousPlaces.jsx';
import { cityKey, famousIn } from './data/famousPlaces.js';
import { locateFamous } from './services/famous.js';
import TripTools from './components/TripTools.jsx';
import RecentPlans from './components/RecentPlans.jsx';
import { useI18n } from './i18n/I18n.jsx';
import Icon from './components/icons.jsx';
import Toast from './components/Toast.jsx';
import Compass from './components/Compass.jsx';
import HeroBar from './components/HeroBar.jsx';
import WelcomeTour from './components/WelcomeTour.jsx';
import { tap } from './utils/feedback.js';
import './components/ui-extras.css';
import './components/features.css';
import './components/theme.css';
import './components/v2-extras.css';
import './components/premium.css';

const KEY_PLACES = 'trp.places'; // places you have looked up, shown as suggestions
const KEY_THEME = 'trp.theme';
const KEY_TOUR = 'trp.tourSeen'; // the welcome tour opens by itself only on the first visit
const KEY_FEEDBACK = 'trp.feedback'; // sound and vibration when a stop is added (off by default)
const KEY_RECENT = 'trp.recentPlans'; // routes you moved away from, kept for 30 days
// The search starts empty on every refresh. Older saved copies of the last route are removed.
const KEY_LAST = 'trp.lastRoute';
try {
  localStorage.removeItem(KEY_LAST);
} catch {
  // Storage not available: nothing to clear.
}

const NO_STOPS = []; // one shared empty list, so the map does not redraw on every render
const NO_LOCAL = { from: [], to: [] };

/** Puts a new stop where it adds the least distance between from and to. */
function insertStop(list, stop, from, to) {
  const pts = [from, ...list, to];
  let bestAt = 0;
  let bestExtra = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const extra = haversineKm(pts[i], stop) + haversineKm(stop, pts[i + 1]) - haversineKm(pts[i], pts[i + 1]);
    if (extra < bestExtra) {
      bestExtra = extra;
      bestAt = i;
    }
  }
  const next = [...list];
  next.splice(bestAt, 0, stop);
  return next;
}

export default function App() {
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
  // Phones only: the search card is open over a route that is already showing (see mobile.css).
  const [changingTrip, setChangingTrip] = useState(false);
  const [stops, setStops] = useState([]); // stops in route order: From → stops → To
  const [road, setRoad] = useState(null); // driving route through the stops, or null
  const [online, setOnline] = useState(() => navigator.onLine);
  const [roadLoading, setRoadLoading] = useState(false);
  const [roadError, setRoadError] = useState(null); // why the straight line is shown instead, if it is
  const [toast, setToast] = useState(null); // { message }
  const [feedbackOn, setFeedbackOn] = useState(() => load(KEY_FEEDBACK, false));
  const [theme, setTheme] = useState(() =>
    load(KEY_THEME, window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  );
  // Places you have looked up (any place in India). These are the suggestions in the search boxes.
  const [places, setPlaces] = useState(() => load(KEY_PLACES, []));
  // Recent plans: a route is saved here when you choose a different From or To. Expires after 30 days.
  const [recent, setRecent] = useState(() => pruneRecentPlans(load(KEY_RECENT, [])));
  const [recentWarning, setRecentWarning] = useState(null); // shown when the list is full
  // Famous places picked for the To city before Search. Search moves them into the plan.
  const [picks, setPicks] = useState({ key: null, list: [] });
  const [famousClosed, setFamousClosed] = useState(null); // the city whose card was closed with ×
  const latest = useRef({}); // the newest values, for code that goes on after waiting for the server
  const [tourOpen, setTourOpen] = useState(() => !load(KEY_TOUR, false) && !hasTrip(window.location.hash)); // a shared trip is shown first
  const { t } = useI18n();

  useEffect(() => {
    save(KEY_RECENT, recent);
  }, [recent]);

  // Another tab of the app changed Recent plans: take its list, so this tab does not overwrite it with an old one.
  useEffect(() => {
    function onStorage(e) {
      if (e.key === KEY_RECENT) setRecent(pruneRecentPlans(load(KEY_RECENT, [])));
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Tell the user when there is no connection.
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  // Pressing Search looks up any typed From or To that was not picked yet, shows the route and its stops box,
  // and saves the route (From, To and its stops) to Recent plans.
  async function searchRoute() {
    const fromName = fromText.trim();
    const toName = toText.trim();
    if (!(from || fromName) || !(to || toName)) return;
    try {
      const f = from || (await lookupPlace(fromName));
      const toPlace = to || (await lookupPlace(toName));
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
      // Stops and local places belong to the trip that was searched. A different trip starts with the ones
      // saved for it in Recent plans, or empty when it was never saved.
      const sameTrip = Boolean(searchedPair) && planKey(searchedPair) === planKey({ from: f, to: toPlace });
      const saved = recent.find((p) => planKey(p) === planKey({ from: f, to: toPlace }));
      const routeStops = sameTrip ? stops : saved?.stops || [];
      let routeLocal = sameTrip ? endLocal : saved?.endLocal || NO_LOCAL;
      const picked = latest.current.picks;
      if (picked.key === cityKey(toPlace.name) && picked.list.length) {
        const known = new Set(routeLocal.to.map((p) => p.id));
        routeLocal = { ...routeLocal, to: [...routeLocal.to, ...picked.list.filter((p) => !known.has(p.id))] };
      }
      setPicks({ key: null, list: [] });
      setEndLocal(routeLocal);
      if (!sameTrip) setStops(routeStops);
      const pair = { from: f, to: toPlace };
      setSearchedPair(pair);
      setChangingTrip(false);
      if (viewingShared && sameTrip) {
        setSharedPair(pair); // still only viewing: Search must not replace the user's own saved trip
        return;
      }
      savePlan({ ...pair, stops: routeStops, endLocal: routeLocal });
    } catch (err) {
      setToast({ message: `Could not find a place: ${err.message}` });
    }
  }

  // Puts a trip in Recent plans. Returns false when the list is full.
  function savePlan(trip) {
    const plan = { ...trip, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, savedAt: Date.now() };
    const isUpdate = recent.some((p) => planKey(p) === planKey(plan));
    if (!isUpdate && recent.length >= MAX_RECENT) {
      setRecentWarning(t('tripsFull', { n: MAX_RECENT }));
      return false;
    }
    setRecentWarning(null);
    setRecent((list) => addRecentPlan(pruneRecentPlans(list), plan));
    setToast({ message: `Saved ${trip.from.name} → ${trip.to.name} to Recent plans` });
    return true;
  }

  // The Save button on a shared trip. After this it is the user's own trip.
  function saveShared() {
    const pair = { from, to };
    if (savePlan({ ...pair, stops, endLocal })) setSearchedPair(pair);
    else setToast({ message: t('tripsFull', { n: MAX_RECENT }) }); // Recent plans is hidden on phones here
  }

  // Open the trip in a shared link, when the app starts or when a link is opened in a tab that has the app.
  useEffect(() => {
    function openLink() {
      if (!hasTrip(window.location.hash)) return;
      const trip = readTrip(window.location.hash);
      if (!trip) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        setToast({ message: t('linkBad') });
        return;
      }
      const pair = { from: trip.from, to: trip.to };
      setFrom(trip.from);
      setTo(trip.to);
      setFromText(trip.from.name);
      setToText(trip.to.name);
      setStops(trip.stops);
      setEndLocal(trip.endLocal);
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

  // Toast hides itself after 4 seconds.
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // The road route is fetched whenever From, To or the stops change.
  useEffect(() => {
    if (!from || !to) {
      setRoad(null);
      setRoadError(null);
      setRoadLoading(false);
      return undefined;
    }
    let cancelled = false;
    const points = [from, ...stops, to];
    const pointsKey = points.map((p) => `${p.lat},${p.lng}`).join(';');
    setRoadLoading(true);
    fetchRoad(points)
      .then((r) => {
        if (!cancelled) {
          setRoad({ ...r, key: pointsKey, points });
          setRoadError(null);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (!navigator.onLine) {
          // Offline: keep the saved road only if it is for these same points.
          setRoad((prev) => (prev?.key === pointsKey ? prev : null));
          setRoadError('offline');
          return;
        }
        setRoad(null);
        setRoadError(err.message);
        setToast({ message: `Road route failed: ${err.message}. Showing straight lines.` });
      })
      .finally(() => {
        if (!cancelled) setRoadLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [from, to, stops]);

  // Keep the 30 most recent places as suggestions.
  function rememberPlace(place) {
    const next = [place, ...places.filter((p) => p.name !== place.name)].slice(0, 30);
    setPlaces(next);
    save(KEY_PLACES, next);
  }

  // Use a place as From or To. The stops stay only if it is the same place the current trip was searched with.
  function choosePlace(which, place) {
    if (which === 'from') setFrom(place);
    else setTo(place);
    if (!searchedPair || placeKey(searchedPair[which]) !== placeKey(place)) {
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

  // Find any real place in India (not only the built-in list) and use it as From or To.
  async function findPlace(text, which) {
    try {
      const place = await lookupPlace(text);
      rememberPlace(place);
      choosePlace(which, place);
      if (which === 'from') setFromText(place.name);
      else setToText(place.name);
      setToast({ message: `Found ${place.name}` });
    } catch (err) {
      setToast({ message: `Could not find "${text}": ${err.message}. Live search must be running.` });
    }
  }

  function closeTour() {
    setTourOpen(false);
    save(KEY_TOUR, true);
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    save(KEY_THEME, next);
  }

  function toggleFeedback() {
    const next = !feedbackOn;
    setFeedbackOn(next);
    save(KEY_FEEDBACK, next);
    if (next) tap(); // a sample, so the user hears what it sounds like
  }

  function swap() {
    setFrom(to);
    setTo(from);
    setFromText(toText);
    setToText(fromText);
    setStops([]);
    setSearchedPair(null);
    setToast({ message: 'Swapped From and To' });
  }

  // Open a recent plan: its From, To and stops come back, with the places attached to them.
  function openPlan(plan) {
    setFrom(plan.from);
    setTo(plan.to);
    setStops(plan.stops);
    setEndLocal(plan.endLocal || NO_LOCAL);
    setFromText(plan.from.name);
    setToText(plan.to.name);
    setSearchedPair({ from: plan.from, to: plan.to });
    setChangingTrip(false);
    setToast({ message: `Opened ${plan.from.name} → ${plan.to.name}` });
  }

  function removePlan(id) {
    setRecent((list) => list.filter((p) => p.id !== id));
    setRecentWarning(null);
  }

  // Star a trip to mark it as important (it is kept even when newer trips are saved).
  function starPlan(id) {
    setRecent((list) => capRecent(toggleStar(list, id)));
  }

  // Give a trip its own name, such as "Kashmir trip". An empty name shows From → To again.
  function renameRecent(id, name) {
    setRecent((list) => renamePlan(list, id, name));
  }

  // Add a stop where it adds the least distance between From and To. Clicking it again removes it.
  function addStop(place) {
    if (!from || !to) {
      setToast({ message: 'Choose From and To first.' });
      return;
    }
    const stop = { ...place, id: placeId(place) };
    if (stops.some((s) => s.id === stop.id)) return;
    setStops((list) => insertStop(list, stop, from, to));
    if (feedbackOn) tap();
  }

  // Add a stop at a given position in the stops list, used by the arrow beside each stop.
  function addStopAt(place, position) {
    const stop = { ...place, id: placeId(place) };
    if (stops.some((s) => s.id === stop.id)) return;
    setStops((list) => [...list.slice(0, position), stop, ...list.slice(position)]);
    if (feedbackOn) tap();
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

  function removeStop(id) {
    setStops((list) => list.filter((s) => s.id !== id));
  }

  // The route is drawn and listed only after Search (or Open from Recent plans), not as soon as From and To are picked.
  const shown = Boolean(from && to && searchedPair && searchedPair.from === from && searchedPair.to === to);

  // The famous places card. A city from our own list shows as soon as its name is typed.
  const famousCity = to?.name || (famousIn(toText) ? toText.trim() : null);
  const famous = useFamous(famousCity, Boolean(famousCity));
  const famousOpen = famous.items.length > 0 && famousClosed !== famous.key;
  const famousPicked = shown ? endLocal.to : picks.key === famous.key ? picks.list : [];
  latest.current = { picks, shown, famousKey: famous.key };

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
      setToast({ message: t('famousFail', { place: item.name }) });
      return;
    }
    if (latest.current.famousKey !== key) return; // the city was changed while waiting
    if (latest.current.shown) setEndLocal((e) => ({ ...e, to: [...e.to.filter((p) => p.id !== place.id), place] }));
    else setPicks((p) => ({ key, list: [...(p.key === key ? p.list : []), place] }));
    if (feedbackOn) tap();
  }

  const nearby = useNearby({ road, tripKey: shown ? planKey(searchedPair) : null });

  // Keep the saved copy in Recent plans up to date when stops or local places change after Search.
  useEffect(() => {
    if (shown && !viewingShared) setRecent((list) => updatePlan(list, planKey(searchedPair), { stops, endLocal }));
  }, [shown, viewingShared, searchedPair, stops, endLocal]);

  return (
    <div className={`app${changingTrip ? ' changing-trip' : ''}`} data-theme={theme}>
      <HeroBar soundOn={feedbackOn} onToggleSound={toggleFeedback} onOpenTour={() => setTourOpen(true)} />

      {tourOpen && <WelcomeTour onClose={closeTour} />}

      <RouteMap from={shown ? from : null} to={shown ? to : null} stops={shown ? stops : NO_STOPS} road={road} roadFailed={Boolean(roadError)} nearby={nearby.items} nearbyKind={nearby.kind} />

      <SearchCard
        cities={places}
        fromText={fromText}
        toText={toText}
        setFromText={(text) => typePlace('from', text)}
        setToText={(text) => typePlace('to', text)}
        setFrom={(c) => choosePlace('from', c)}
        setTo={(c) => choosePlace('to', c)}
        onSwap={swap}
        ready={Boolean((from || fromText.trim()) && (to || toText.trim()))}
        onSearch={searchRoute}
        onLookupFrom={(t) => findPlace(t, 'from')}
        onLookupTo={(t) => findPlace(t, 'to')}
        theme={theme}
        onToggleTheme={toggleTheme}
        onBack={shown && changingTrip ? () => setChangingTrip(false) : null}
      >
        {famousOpen && (
          <FamousPlaces
            key={famous.key}
            city={famousCity}
            items={famous.items}
            isAdded={(item) => famousPicked.some((p) => p.name === item.name)}
            onToggle={toggleFamous}
            onClose={() => setFamousClosed(famous.key)}
          />
        )}
      </SearchCard>

      {shown && !changingTrip && (
        <button type="button" className="trip-change" onClick={() => setChangingTrip(true)}>
          <Icon name="pencil" size={14} /> {t('changeTrip')}
        </button>
      )}

      <Compass />

      {!online && <div className="offline-note" role="status">{t('offline')}</div>}

      {toast && <Toast message={toast.message} />}

      {shown && (
        <div className="results-wrap">
          {viewingShared && (
            <div className="shared-note" role="status">
              <span>
                <Icon name="share" size={14} /> {t(recent.some((p) => planKey(p) === planKey(searchedPair)) ? 'sharedReplace' : 'sharedNote')}
              </span>
              <button type="button" onClick={saveShared}>{t('sharedSave')}</button>
            </div>
          )}
          <StopsPanel
            key={`${from.name}|${to.name}`}
            from={from}
            to={to}
            stops={stops}
            onAdd={addStop}
            onRemove={removeStop}
            getLink={() => tripLink({ from, to, stops, endLocal })}
            onToast={(message) => setToast({ message })}
            road={road}
            places={places}
            onAddLocal={addLocal}
            onRemoveLocal={removeLocal}
            fromLocal={endLocal.from}
            toLocal={endLocal.to}
            onAddAt={addStopAt}
            roadLoading={roadLoading}
            roadError={roadError}
          />
          <TripTools
            from={from}
            to={to}
            nearby={nearby}
            isStop={(p) => stops.some((s) => s.id === placeId(p))}
            onAdd={(p) => addStop({ name: p.name, address: p.address, lat: p.lat, lng: p.lng, poi: true })}
            onRemove={(p) => removeStop(placeId(p))}
          />
        </div>
      )}

      {/* Floats in the bottom-left corner, over the map */}
      <RecentPlans plans={recent} onOpen={openPlan} onRemove={removePlan} onStar={starPlan} onRename={renameRecent} warning={recentWarning} folded={famousOpen} />
    </div>
  );
}
