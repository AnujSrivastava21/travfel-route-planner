import { useEffect, useState } from 'react';
import { fetchRoad, lookupPlace } from './services/routeApi.js';
import { load, save } from './utils/storage.js';
import { haversineKm } from './utils/geo.js';
import { addRecentPlan, capRecent, MAX_RECENT, planKey, pruneRecentPlans, renamePlan, toggleStar } from './utils/recentPlans.js';
import SearchCard from './components/SearchCard.jsx';
import RouteMap from './components/RouteMap.jsx';
import StopsPanel, { placeId } from './components/StopsPanel.jsx';
import RecentPlans from './components/RecentPlans.jsx';
import { useI18n } from './i18n/I18n.jsx';
import Toast from './components/Toast.jsx';
import Compass from './components/Compass.jsx';
import HeroBar from './components/HeroBar.jsx';
import { tap } from './utils/feedback.js';
import './components/ui-extras.css';
import './components/features.css';
import './components/theme.css';
import './components/v2-extras.css';
import './components/premium.css';

const KEY_PLACES = 'trp.places'; // places you have looked up, shown as suggestions
const KEY_THEME = 'trp.theme';
const KEY_FEEDBACK = 'trp.feedback'; // sound and vibration when a stop is added (off by default)
const KEY_RECENT = 'trp.recentPlans'; // routes you moved away from, kept for 30 days
// The search starts empty on every refresh. Older saved copies of the last route are removed.
const KEY_LAST = 'trp.lastRoute';
try {
  localStorage.removeItem(KEY_LAST);
} catch {
  // Storage not available: nothing to clear.
}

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
  const [endLocal, setEndLocal] = useState({ from: [], to: [] });
  // The From/To the last Search (or Recent plan) was for. The route shows only while From and To still match it.
  const [searchedPair, setSearchedPair] = useState(null);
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
  const { t } = useI18n();

  useEffect(() => {
    save(KEY_RECENT, recent);
  }, [recent]);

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
      if (!searchedPair || searchedPair.from.name !== f.name || searchedPair.to.name !== toPlace.name) {
        setEndLocal({ from: [], to: [] }); // a different trip: the From and To places start empty
      }
      setSearchedPair({ from: f, to: toPlace });
      const routeStops = from && to ? stops : [];
      if (!from || !to) setStops([]);
      const plan = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, from: f, to: toPlace, stops: routeStops, savedAt: Date.now() };
      const isUpdate = recent.some((p) => planKey(p) === planKey(plan));
      if (!isUpdate && recent.length >= MAX_RECENT) {
        setRecentWarning(t('tripsFull', { n: MAX_RECENT }));
        return;
      }
      setRecentWarning(null);
      setRecent((list) => addRecentPlan(pruneRecentPlans(list), plan));
      setToast({ message: `Saved ${f.name} → ${toPlace.name} to Recent plans` });
    } catch (err) {
      setToast({ message: `Could not find a place: ${err.message}` });
    }
  }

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
    const pointsKey = [from, ...stops, to].map((p) => `${p.lat},${p.lng}`).join(';');
    setRoadLoading(true);
    fetchRoad([from, ...stops, to])
      .then((r) => {
        if (!cancelled) {
          setRoad({ ...r, key: pointsKey });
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

  // Find any real place in India (not only the built-in list) and use it as From or To.
  async function findPlace(text, which) {
    try {
      const place = await lookupPlace(text);
      rememberPlace(place);
      if (which === 'from') {
        setFrom(place);
        setFromText(place.name);
      } else {
        setTo(place);
        setToText(place.name);
      }
      setStops([]);
      setToast({ message: `Found ${place.name}` });
    } catch (err) {
      setToast({ message: `Could not find "${text}": ${err.message}. Live search must be running.` });
    }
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
    setToast({ message: 'Swapped From and To' });
  }

  // Open a recent plan: its From, To and stops come back, and the route you were on is saved first.
  function openPlan(plan) {
    setFrom(plan.from);
    setTo(plan.to);
    setStops(plan.stops);
    setFromText(plan.from.name);
    setToText(plan.to.name);
    setSearchedPair({ from: plan.from, to: plan.to });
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

  // A local place (a shop, a sight) is attached to the nearest stop by its coordinates, and listed under that stop.
  function addLocal(place) {
    if (!stops.length) return addStop(place);
    const id = placeId(place);
    // Candidate rows: From, each stop, and To. The place goes to the one whose coordinates are closest.
    const rows = [
      { key: 'from', point: from },
      ...stops.map((s) => ({ key: s.id, point: s })),
      { key: 'to', point: to },
    ].filter((r) => r.point);
    const nearest = rows.reduce((best, r) => (haversineKm(r.point, place) < haversineKm(best.point, place) ? r : best));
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

  return (
    <div className="app" data-theme={theme}>
      <HeroBar soundOn={feedbackOn} onToggleSound={toggleFeedback} />

      <RouteMap from={shown ? from : null} to={shown ? to : null} stops={stops} road={road} />

      <SearchCard
        cities={places}
        fromText={fromText}
        toText={toText}
        setFromText={setFromText}
        setToText={setToText}
        setFrom={(c) => {
          setFrom(c);
          setStops([]);
        }}
        setTo={(c) => {
          setTo(c);
          setStops([]);
        }}
        onSwap={swap}
        ready={Boolean((from || fromText.trim()) && (to || toText.trim()))}
        onSearch={searchRoute}
        onLookupFrom={(t) => findPlace(t, 'from')}
        onLookupTo={(t) => findPlace(t, 'to')}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <Compass />

      {!online && <div className="offline-note" role="status">{t('offline')}</div>}

      {toast && <Toast message={toast.message} />}

      {shown && (
        <div className="results-wrap">
          <StopsPanel
            key={`${from.name}|${to.name}`}
            from={from}
            to={to}
            stops={stops}
            onAdd={addStop}
            onRemove={removeStop}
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
        </div>
      )}

      {/* Floats in the bottom-left corner, over the map */}
      <RecentPlans plans={recent} onOpen={openPlan} onRemove={removePlan} onStar={starPlan} onRename={renameRecent} warning={recentWarning} />
    </div>
  );
}
