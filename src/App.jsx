import { useEffect, useMemo, useState } from 'react';
import { STATIONS } from './data/stations.js';
import { fetchRouteOptions, lookupPlace } from './services/routeApi.js';
import { nowHHMM } from './utils/time.js';
import { load, save } from './utils/storage.js';
import { useDepartureReminder, useNearStation } from './hooks/useAlerts.js';
import SearchCard from './components/SearchCard.jsx';
import RouteMap from './components/RouteMap.jsx';
import RouteList from './components/RouteList.jsx';
import Legend, { groupOf } from './components/Legend.jsx';
import Toast from './components/Toast.jsx';
import Compass from './components/Compass.jsx';
import HeroBar from './components/HeroBar.jsx';
import { tap } from './utils/feedback.js';
import DepartureTime from './components/DepartureTime.jsx';
import SavedTrips from './components/SavedTrips.jsx';
import './components/ui-extras.css';
import './components/features.css';
import './components/theme.css';
import './components/v2-extras.css';
import './components/premium.css';

const KEY_SAVED = 'trp.savedTrips';
const KEY_CACHE = 'trp.cache';
const KEY_PLACES = 'trp.places'; // places you have looked up, shown as suggestions
const KEY_THEME = 'trp.theme';
const KEY_MOTION = 'trp.reduceMotion';
const KEY_FARES = 'trp.fareHistory'; // lowest fare seen per route, one entry per live search
const KEY_FEEDBACK = 'trp.feedback'; // sound and vibration on Search and Save (off by default)

/** Total fare of one option: the sum of its legs' prices. */
function totalFare(opt) {
  return opt.legs.reduce((sum, l) => sum + (l.price ?? 0), 0);
}

/** Browser notification, only if the user has allowed notifications. */
function notify(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      /* some browsers block notifications from file pages; the in-app toast still shows */
    }
  }
}

export default function App() {
  const [fromText, setFromText] = useState('');
  const [toText, setToText] = useState('');
  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  const [searched, setSearched] = useState(false);
  const [options, setOptions] = useState([]);
  const [direct, setDirect] = useState(null); // { road, train } trip totals
  const [selectedId, setSelectedId] = useState(null);
  const [hoverLegs, setHoverLegs] = useState([]); // legs of the hovered option → stations and bold routes
  const [highlight, setHighlight] = useState(null); // 'train' | 'bus' | null (legend click)
  const [toast, setToast] = useState(null); // { message, onUndo }
  const [loading, setLoading] = useState(false);
  const [animMode, setAnimMode] = useState('sequence'); // 'sequence' | 'all'
  // Reduce motion turns off looping animations. Starts from the saved choice, or the device setting.
  const [reduceMotion, setReduceMotion] = useState(() =>
    load(KEY_MOTION, window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  );
  // Journey playback for the selected option.
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  // Stop-by-stop reveal: how many legs of the selected option are shown (null = all).
  const [revealCount, setRevealCount] = useState(null);
  // Focus on hover: when on, only the route card under the mouse is drawn on the map.
  const [focusHover, setFocusHover] = useState(false);
  const [hoverId, setHoverId] = useState(null);
  // Tabs: All / Train / Bus. Filters the cards and the map together.
  const [modeFilter, setModeFilter] = useState('all');
  // Optional sound and vibration on Search and Save. Off by default.
  const [feedbackOn, setFeedbackOn] = useState(() => load(KEY_FEEDBACK, false));
  // Lowest fare found on each live search, per route.
  const [fareHistory, setFareHistory] = useState(() => load(KEY_FARES, {}));

  // Theme: 'light' or 'dark'. Starts from the saved choice, or the device setting.
  const [theme, setTheme] = useState(() =>
    load(KEY_THEME, window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  );

  // Departure time
  const [departMode, setDepartMode] = useState('now'); // 'now' | 'evening' | 'custom'
  const [customTime, setCustomTime] = useState('09:00');
  const departAt = departMode === 'now' ? nowHHMM() : departMode === 'evening' ? '18:00' : customTime;

  // Alerts (reminder + transfer station)
  const [alertsOn, setAlertsOn] = useState(false);

  // Saved trips and cached results (for offline use)
  const [savedTrips, setSavedTrips] = useState(() => load(KEY_SAVED, []));
  const [cache, setCache] = useState(() => load(KEY_CACHE, {}));
  // Places you have looked up (any place in India). These are the suggestions in the search boxes.
  const [places, setPlaces] = useState(() => load(KEY_PLACES, []));
  const [online, setOnline] = useState(navigator.onLine);

  // Toast hides itself after 4 seconds.
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Track connection state for the offline banner.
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

  const selectedOpt = options.find((o) => o.id === selectedId) || null;

  // A new selection starts playback and the stop reveal again.
  useEffect(() => {
    setRevealCount(null);
    setPlaying(true);
  }, [selectedId]);

  // Map lookup list: our city list plus any live stops (Google gives their coordinates).
  const mapCities = useMemo(() => {
    const list = [...places];
    [from, to].forEach((p) => p && !list.some((c) => c.name === p.name) && list.push(p));
    options.forEach((o) =>
      o.legs.forEach((l) =>
        [[l.from, l.fromPoint], [l.to, l.toPoint]].forEach(([name, point]) => {
          if (point && !list.some((c) => c.name === name)) list.push({ name, lat: point.lat, lng: point.lng });
        })
      )
    );
    return list;
  }, [places, from, to, options]);

  // Transfer station: where the user changes vehicle on the selected option.
  let transfer = null;
  if (selectedOpt && selectedOpt.legs.length > 1) {
    const city = selectedOpt.legs[0].to;
    const kind = groupOf(selectedOpt.legs[1].mode) === 'bus' ? 'bus' : 'train';
    const place = STATIONS[city]?.[kind];
    if (place) transfer = { name: `${city}: ${place.name}`, lat: place.lat, lng: place.lng };
  }

  // Reminder 30 min before departure. Not used for "Leave now".
  useDepartureReminder({
    departAt,
    enabled: alertsOn && Boolean(selectedOpt) && departMode !== 'now',
    onFire: (kind) => {
      if (kind === 'reminder') {
        const msg = `Leave in 30 minutes. Departure at ${departAt}.`;
        setToast({ message: msg });
        notify('Time to get ready', msg);
      } else {
        setToast({ message: 'Departure is less than 30 minutes away. Head to the station now.' });
      }
    },
  });

  // Near-transfer alert: fires once when the user is within 2 km of the transfer station.
  useNearStation({
    target: transfer,
    enabled: alertsOn && Boolean(transfer),
    radiusKm: 2,
    onNear: () => {
      const msg = `You are near the transfer station: ${transfer.name}`;
      setToast({ message: msg });
      notify('Transfer station nearby', msg);
    },
    onError: (msg) => setToast({ message: msg }),
  });

  function toggleAlerts() {
    const next = !alertsOn;
    if (next && !selectedOpt) {
      setToast({ message: 'Select a route option first, then turn on alerts.' });
      return;
    }
    if (next && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission(); // must come from this click
    }
    setAlertsOn(next);
    if (next) setToast({ message: 'Alerts on: 30-minute reminder and transfer-station alert.' });
  }

  function resetResults() {
    setSearched(false);
    setOptions([]);
    setDirect(null);
    setSelectedId(null);
    setHoverLegs([]);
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
      resetResults();
      setToast({ message: `Found ${place.name} (${place.lat.toFixed(3)}, ${place.lng.toFixed(3)})` });
    } catch (err) {
      setToast({ message: `Could not find "${text}": ${err.message}. Live search must be running.` });
    }
  }

  // Keep the 30 most recent places as suggestions.
  function rememberPlace(place) {
    const next = [place, ...places.filter((p) => p.name !== place.name)].slice(0, 30);
    setPlaces(next);
    save(KEY_PLACES, next);
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    save(KEY_THEME, next);
  }

  // Sound and vibration, only when the user has turned them on.
  function feel() {
    if (feedbackOn) tap();
  }

  function toggleFeedback() {
    const next = !feedbackOn;
    setFeedbackOn(next);
    save(KEY_FEEDBACK, next);
    if (next) tap(); // a sample, so the user hears what it sounds like
  }

  function toggleMotion() {
    const next = !reduceMotion;
    setReduceMotion(next);
    save(KEY_MOTION, next);
  }

  function swap() {
    // Remember the current values so Undo can restore them exactly.
    const before = { from, to, fromText, toText };
    setFrom(to);
    setTo(from);
    setFromText(toText);
    setToText(fromText);
    resetResults();
    setToast({
      message: 'Swapped From and To',
      onUndo: () => {
        setFrom(before.from);
        setTo(before.to);
        setFromText(before.fromText);
        setToText(before.toText);
        resetResults();
        setToast(null);
      },
    });
  }

  // Remember the lowest fare found for this route on each live search (price history).
  function recordFare(key, opts) {
    const priced = opts.filter((o) => o.fare);
    if (!priced.length) return;
    const best = priced.reduce((a, b) => (totalFare(b) < totalFare(a) ? b : a));
    const entry = { at: Date.now(), price: totalFare(best), estimated: Boolean(best.fare.estimated), departAt };
    const next = { ...fareHistory, [key]: [entry, ...(fareHistory[key] || [])].slice(0, 20) };
    setFareHistory(next);
    save(KEY_FARES, next);
  }

  // Search. The only network call is fetchRouteOptions. Results are cached so the
  // same route can be shown offline; if offline, the cached copy is used.
  async function handleSearch() {
    if (!from || !to || loading) return; // both cities needed (also covers the Enter key)
    feel();
    const key = `${from.name}|${to.name}`;
    setLoading(true);
    setSelectedId(null);

    let data = [];
    let totals = null;
    let fromCache = null;

    try {
      if (!navigator.onLine) throw new Error('offline');
      const result = await fetchRouteOptions(from, to, { departAt });
      if (result.note) setToast({ message: result.note });
      data = result.options;
      totals = result.direct;
      const next = { ...cache, [key]: { options: data, direct: totals, savedAt: Date.now() } };
      setCache(next);
      save(KEY_CACHE, next);
      recordFare(key, data);
    } catch (err) {
      setToast({ message: `Live search failed: ${err.message}. Check that the server is running (npm run server).` });
      fromCache = cache[key] || null;
      if (fromCache) {
        data = fromCache.options;
        totals = fromCache.direct;
      }
    }

    setOptions(data);
    setDirect(totals);
    setSearched(true);
    setLoading(false);

    if (fromCache) {
      setToast({ message: `Offline: showing saved results from ${new Date(fromCache.savedAt).toLocaleDateString('en-IN')}` });
    } else if (!navigator.onLine && !data.length) {
      setToast({ message: "You're offline and this route isn't saved yet." });
    }
  }

  // Save the current results so they can be opened later without a connection.
  function saveTrip() {
    feel();
    if (!searched || !options.length || !from || !to) {
      setToast({ message: 'Search a route with options first, then save it.' });
      return;
    }
    const id = `${from.name}|${to.name}`;
    const trip = { id, from, to, fromName: from.name, toName: to.name, departAt, savedAt: Date.now(), options, direct, notes: savedTrips.find((t) => t.id === id)?.notes || '' };
    const next = [trip, ...savedTrips.filter((t) => t.id !== id)];
    setSavedTrips(next);
    save(KEY_SAVED, next);
    setToast({ message: 'Trip saved. It opens without a connection.' });
  }

  function openTrip(trip) {
    const f = trip.from;
    const t = trip.to;
    if (!f || !t) {
      setToast({ message: 'This trip was saved before places were stored. Search it again and save.' });
      return;
    }
    setFrom(f);
    setTo(t);
    setFromText(f.name);
    setToText(t.name);
    setOptions(trip.options);
    setDirect(trip.direct);
    setSearched(true);
    setSelectedId(null);
    setToast({ message: `Opened saved trip: ${trip.fromName} → ${trip.toName}` });
  }

  function deleteTrip(id) {
    const next = savedTrips.filter((t) => t.id !== id);
    setSavedTrips(next);
    save(KEY_SAVED, next);
  }

  // Trip notes (packing reminders, fare tips) are saved with the trip.
  function updateNote(id, notes) {
    const next = savedTrips.map((t) => (t.id === id ? { ...t, notes } : t));
    setSavedTrips(next);
    save(KEY_SAVED, next);
  }

  return (
    <div className={`app${reduceMotion ? ' reduce-motion' : ''}`} data-theme={theme}>
      {!online && <div className="offline-pill">You're offline. Saved trips still work.</div>}

      <HeroBar soundOn={feedbackOn} onToggleSound={toggleFeedback} />

      <RouteMap
        from={from}
        to={to}
        searched={searched}
        direct={direct}
        options={options}
        selectedId={selectedId}
        animMode={animMode}
        reduceMotion={reduceMotion}
        playing={playing}
        speed={speed}
        focusId={focusHover ? hoverId : null}
        modeFilter={modeFilter}
        hoverLegs={hoverLegs}
        highlight={highlight}
        cities={mapCities}
      />

      <SearchCard
        cities={places}
        fromText={fromText}
        toText={toText}
        setFromText={(t) => { setFromText(t); resetResults(); }}
        setToText={(t) => { setToText(t); resetResults(); }}
        setFrom={(c) => { setFrom(c); resetResults(); }}
        setTo={(c) => { setTo(c); resetResults(); }}
        onSwap={swap}
        onLookupFrom={(t) => findPlace(t, 'from')}
        onLookupTo={(t) => findPlace(t, 'to')}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSearch={handleSearch}
        loading={loading}
        canSearch={Boolean(from && to)}
      >
        <DepartureTime
          mode={departMode}
          custom={customTime}
          departAt={departAt}
          onMode={setDepartMode}
          onCustom={setCustomTime}
        />
      </SearchCard>

      <Legend highlight={highlight} onToggle={(group) => setHighlight((h) => (h === group ? null : group))} />
      <SavedTrips trips={savedTrips} onOpen={openTrip} onDelete={deleteTrip} onNote={updateNote} />
      <Compass />

      {toast && <Toast message={toast.message} onUndo={toast.onUndo} />}

      {(loading || searched) && (
        <div className="results-wrap">
          <div className="toolbar panel wide">
            {options.length > 0 && (
              <>
                <button className={animMode === 'sequence' ? 'on' : ''} onClick={() => setAnimMode('sequence')} title="Animate one leg after another">
                  Sequential
                </button>
                <button className={animMode === 'all' ? 'on' : ''} onClick={() => setAnimMode('all')} title="Animate all legs at the same time">
                  All at once
                </button>
              </>
            )}
            {selectedOpt && (
              <>
                <button onClick={() => setPlaying((p) => !p)} disabled={reduceMotion} title="Play or pause the moving icons on the selected route">
                  {playing ? '⏸ Pause' : '▶ Play'}
                </button>
                <select className="ctl-select" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} disabled={reduceMotion} title="Playback speed">
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                </select>
                <button onClick={() => setRevealCount((c) => (c === null ? 1 : Math.min(c + 1, selectedOpt.legs.length)))} title="Show the next stop of the selected route">
                  ➡ Next stop
                </button>
                <button onClick={() => setRevealCount(null)} disabled={revealCount === null} title="Show every stop">Show all</button>
              </>
            )}
            <button onClick={saveTrip} title="Save this trip. It opens without a connection.">💾 Save</button>
            {options.length > 0 && (
              <button className={focusHover ? 'on' : ''} onClick={() => setFocusHover((f) => !f)} title="When on, hovering a route card shows only that route on the map">
                🎯 {focusHover ? 'Focus on' : 'Focus on hover'}
              </button>
            )}
            <button className={reduceMotion ? 'on' : ''} onClick={toggleMotion} title="Turn off looping animations">
              🎞️ {reduceMotion ? 'Motion off' : 'Reduce motion'}
            </button>
            <button className={alertsOn ? 'alert-on' : ''} onClick={toggleAlerts} title="30-minute departure reminder and transfer-station alert">
              🔔 {alertsOn ? 'Alerts on' : 'Alerts'}
            </button>
          </div>
          <RouteList
            options={options}
            direct={direct}
            selectedId={selectedId}
            highlight={highlight}
            onSelect={setSelectedId}
            onHoverOption={(opt) => { setHoverLegs(opt ? opt.legs : []); setHoverId(opt ? opt.id : null); }}
            loading={loading}
            from={from}
            to={to}
            departAt={departAt}
            priceHistory={fareHistory[`${from?.name}|${to?.name}`] || []}
            revealCount={revealCount}
            reduceMotion={reduceMotion}
            filter={modeFilter}
            onFilter={setModeFilter}
          />
        </div>
      )}
    </div>
  );
}
