import { Fragment, useEffect, useRef, useState } from 'react';
import { fetchSights } from '../services/routeApi.js';
import { haversineKm } from '../utils/geo.js';
import { fmtDur, fmtKm } from '../utils/format.js';
import { elementToPng } from '../utils/elementImage.js';
import { useI18n } from '../i18n/I18n.jsx';
import './stops.css';

const MAX_QUERIES = 6;

// Line icons for the itinerary buttons (they use the button's text colour).
const iconProps = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' };
const IconShare = () => (
  <svg {...iconProps}>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="M8.6 13.5l6.8 4" />
    <path d="M15.4 6.5l-6.8 4" />
  </svg>
);
const IconDownload = () => (
  <svg {...iconProps}>
    <path d="M12 4v11" />
    <path d="M7 10l5 5 5-5" />
    <path d="M5 20h14" />
  </svg>
);
const IconClose = () => (
  <svg {...iconProps}>
    <path d="M6 6l12 12" />
    <path d="M18 6L6 18" />
  </svg>
);

/** Stable id for a place, so the same place is recognised across searches. */
export const placeId = (p) => `${p.name}|${p.lat}|${p.lng}`;

/**
 * Route builder: the route runs From → stops → To. Search for places, then click one to add it.
 * The parent puts each new stop where it adds the least distance. Click a stop again to remove it.
 */
export default function StopsPanel({ from, to, stops = [], places = [], fromLocal = [], toLocal = [], onAdd, onAddAt, onAddLocal, onRemoveLocal, onRemove, road, roadLoading = false, roadError = null }) {
  const [text, setText] = useState('');
  const [groups, setGroups] = useState([]); // [{ query, places, error }]
  const [loading, setLoading] = useState(false);
  const [shareError, setShareError] = useState(null);
  const [viewing, setViewing] = useState(false); // View Itinerary is open
  const captureRef = useRef(null); // a hidden copy of the itinerary card, used to make the picture
  const { t } = useI18n();
  // A city or town (locality or administrative area), as opposed to a sight, shop or station.
  const CITY_TYPES = ['locality', 'administrative_area_level_1', 'administrative_area_level_2', 'administrative_area_level_3'];
  const isCity = (p) => (p.types || []).some((t) => CITY_TYPES.includes(t));
  // The local places attached to a row: 'from', 'to', or a stop's id.
  const localsOf = (key) => (key === 'from' ? fromLocal : key === 'to' ? toLocal : stops.find((s) => s.id === key)?.local || []);
  // A place is "added" when it is a stop, or a local place attached to a row.
  const isAdded = (p) =>
    stops.some((s) => s.id === placeId(p)) ||
    [fromLocal, toLocal, ...stops.map((s) => s.local || [])].some((list) => list.some((l) => l.id === placeId(p)));
  // The row a local place is attached to ('from', 'to' or a stop's id), if any.
  const ownerOf = (p) => {
    const id = placeId(p);
    if (fromLocal.some((l) => l.id === id)) return 'from';
    if (toLocal.some((l) => l.id === id)) return 'to';
    return stops.find((s) => (s.local || []).some((l) => l.id === id))?.id ?? null;
  };
  // Tourist places near each stop, loaded when its arrow is opened. Keyed by the stop's id.
  const [sights, setSights] = useState({}); // { [stopId]: { loading, places } }
  const [openStop, setOpenStop] = useState(null); // the stop whose dropdown is open, if any
  function loadSights(stop) {
    if (sights[stop.id]) return;
    setSights((s) => ({ ...s, [stop.id]: { loading: true, places: [] } }));
    fetchSights(`tourist attractions near ${stop.name}`)
      .then((list) => setSights((s) => ({ ...s, [stop.id]: { loading: false, places: list || [] } })))
      .catch(() => setSights((s) => ({ ...s, [stop.id]: { loading: false, places: [] } })));
  }

  // The choices under a stop: tourist places only. City and town names are left out, and so are places already on the route.
  function touristOptions(stop) {
    const cityNames = new Set(
      [from?.name, to?.name, ...stops.map((s) => s.name), ...places.map((p) => p.name)].filter(Boolean)
    );
    const seen = new Set();
    return (sights[stop.id]?.places || []).filter((p) => {
      const id = placeId(p);
      if (p.lat == null || isAdded(p) || cityNames.has(p.name) || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }

  // Search as you type: when you pause for a moment, the places are looked up. No Find button needed.
  useEffect(() => {
    const queries = text.split(',').map((q) => q.trim()).filter(Boolean).slice(0, MAX_QUERIES);
    if (!queries.length) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false; // an older search must not overwrite a newer one
    const timer = setTimeout(async () => {
      setLoading(true);
      const results = await Promise.all(
        queries.map(async (query) => {
          try {
            return { query, places: await fetchSights(query), error: null };
          } catch (err) {
            return { query, places: [], error: err.message };
          }
        })
      );
      if (!cancelled) {
        setGroups(results);
        setLoading(false);
      }
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text]);

  // The points in order: From, the stops, To. Each leg is the distance between two neighbouring points.
  const points = [from, ...stops, to];
  // Road distances per leg when Google gave a road route for these points; otherwise straight-line distances.
  const legs = road?.legs?.length === points.length - 1 ? road.legs : null;
  const legKm = (i) => (legs ? legs[i].distance : haversineKm(points[i], points[i + 1]));

  // The picture (a PNG Blob) of the View Itinerary card, exactly as it looks on screen.
  function makeImage() {
    return elementToPng(captureRef.current);
  }

  const imageName = () => `route-${from.name}-to-${to.name}.png`.replace(/[^A-Za-z0-9.-]+/g, '-');

  function download(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = imageName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // The share sheet where the device has one (phones), otherwise a download.
  async function shareBlob(blob) {
    const file = new File([blob], imageName(), { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: `${from.name} to ${to.name}` });
    } else {
      download(blob);
    }
  }

  // Opens the itinerary card, so it can be checked before it is shared or downloaded.
  function viewImage() {
    setShareError(null);
    setViewing(true);
  }

  function closePreview() {
    setViewing(false);
  }

  async function shareFromPreview() {
    setShareError(null);
    try {
      await shareBlob(await makeImage());
    } catch (err) {
      if (err.name !== 'AbortError') setShareError(`Could not share the image: ${err.message}`);
    }
  }

  async function downloadFromPreview() {
    setShareError(null);
    try {
      download(await makeImage());
    } catch (err) {
      setShareError(`Could not make the image: ${err.message}`);
    }
  }

  // The itinerary card: the same markup is shown in View Itinerary and drawn (hidden) for the picture.
  function renderItinerary(ref) {
    return (
      <div className="stops-itinerary" ref={ref} aria-label={`Itinerary from ${from.name} to ${to.name}`}>
        <div className="itinerary-head">
          <span>{from.name} → {to.name}</span>
          {road && <span className="itinerary-total">{fmtKm(road.distance)} · {fmtDur(road.duration)}</span>}
        </div>
        <ol className="stops-order">
          {points.map((p, idx) => {
            const isStart = idx === 0;
            const isEnd = idx === points.length - 1;
            const key = isStart ? 'from' : isEnd ? 'to' : stops[idx - 1].id;
            const rowLocals = localsOf(key);
            return (
              <Fragment key={`it-${p.name}-${idx}`}>
                <li className={isStart || isEnd ? 'stops-end' : undefined}>
                  {isStart && <span className="dot" style={{ background: '#16a34a' }} />}
                  {!isStart && !isEnd && <span className="stops-num">{idx}</span>}
                  {isEnd && <span className="dot" style={{ background: '#dc2626' }} />} {p.name}
                </li>
                {rowLocals.map((l) => (
                  <li key={`it-${l.id}`} className="stops-local itinerary-place">
                    <span>↳ {l.name}</span>
                    <span className="stops-local-km">{fmtKm(haversineKm(p, l))} away</span>
                  </li>
                ))}
                {!isEnd && (
                  <li className="stops-leg">
                    ↓ {fmtKm(legKm(idx))}
                    {legs ? ` · ${fmtDur(legs[idx].duration)}` : ' (straight)'}
                  </li>
                )}
              </Fragment>
            );
          })}
        </ol>
      </div>
    );
  }

  const summary = roadLoading
    ? 'Drawing the route…'
    : road
      ? `🛣️ ${fmtKm(road.distance)} · ${fmtDur(road.duration)}`
      : `Straight line: ${roadError || 'no road route found'}`;

  return (
    <section className="stops-panel" aria-label="Route with stops">
      <div className="stops-head">
        <h3>{t('yourRoute')}</h3>
        <span className="stops-route">{summary}</span>
      </div>

      <ol className="stops-order">
        {points.map((p, idx) => {
          const isFrom = idx === 0;
          const isTo = idx === points.length - 1;
          const stop = !isFrom && !isTo ? stops[idx - 1] : null;
          // Every row (From, each stop, To) has its own dropdown of attached places.
          const rowKey = isFrom ? 'from' : isTo ? 'to' : stop.id;
          const rowLocals = localsOf(rowKey);
          return (
            <Fragment key={`${p.name}-${idx}`}>
              <li className={isFrom || isTo ? 'stops-end' : undefined}>
                {isFrom && <span className="dot" style={{ background: '#16a34a' }} />}
                {stop && <span className="stops-num">{idx}</span>}
                {isTo && <span className="dot" style={{ background: '#dc2626' }} />} {p.name}
                <button
                  type="button"
                  className={`stops-arrow${openStop === rowKey ? ' open' : ''}`}
                  aria-expanded={openStop === rowKey}
                  aria-label={`Places in ${p.name}`}
                  title={`Places in ${p.name}`}
                  onClick={() => setOpenStop(openStop === rowKey ? null : rowKey)}
                >
                  {rowLocals.length > 0 && <span className="stops-count">{rowLocals.length}</span>}
                </button>
                {stop && (
                  <button type="button" className="stops-x" onClick={() => onRemove(stop.id)} aria-label={`Remove ${stop.name}`}>
                    ×
                  </button>
                )}
              </li>
              {openStop === rowKey && (
                <li className="stops-dropdown">
                  {rowLocals.map((l) => (
                    <div key={`local-${l.id}`} className="stops-local">
                      <span>↳ {l.name}</span>
                      <span className="stops-local-km">{fmtKm(haversineKm(p, l))} away</span>
                      <button type="button" className="stops-x" onClick={() => onRemoveLocal(rowKey, l.id)} aria-label={`Remove ${l.name}`}>
                        ×
                      </button>
                    </div>
                  ))}
                </li>
              )}
              {!isTo && (
                <li className="stops-leg">
                  ↓ {fmtKm(legKm(idx))}
                  {legs ? ` · ${fmtDur(legs[idx].duration)}` : ' (straight)'}
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>

      <div className="stops-actions">
        <button type="button" className="stops-share" onClick={viewImage}>
          View Itinerary
        </button>
      </div>
      {shareError && <div className="stops-error">{shareError}</div>}

      <form onSubmit={(e) => e.preventDefault()} className="stops-form">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('stopsPlaceholder')}
          aria-label={t('stopsPlaceholder')}
        />
      </form>
      <p className="stops-hint">{loading ? t('searching') : t('stopsHint', { n: MAX_QUERIES })}</p>

      {groups.map((g, gi) => (
        <div key={`${g.query}-${gi}`} className="stops-group">
          <div className="stops-query">{g.query}</div>
          {g.error && <div className="stops-error">{g.error}</div>}
          {!g.error && g.places.length === 0 && <div className="stops-empty">{t('noPlaces')}</div>}
          {g.places.length > 0 && (
            <ul>
              {g.places.slice(0, 4).map((p, i) => (
                <li key={`${p.name}-${i}`}>
                  <div className="stops-row">
                    <button
                      type="button"
                      className={`stops-pick${isAdded(p) ? ' on' : ''}`}
                      onClick={() => {
                        setText('');
                        setGroups([]); // hide the results once a place is picked
                        const owner = ownerOf(p);
                        if (owner) onRemoveLocal(owner, placeId(p));
                        else if (stops.some((s) => s.id === placeId(p))) onRemove(placeId(p));
                        else if (isCity(p) || !stops.length) onAdd(p); // a city becomes a stop on the route
                        else onAddLocal(p); // a local place: attach it to the nearest row by coordinates
                      }}
                      disabled={p.lat == null}
                      title={p.lat == null ? 'No coordinates for this place' : 'Add to the route, or remove it'}
                    >
                      {isAdded(p) ? '✓ ' : '+ '}{p.name}
                    </button>
                    {p.lat != null && (
                      <a
                        className="stops-maps"
                        href={`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Open in Google Maps"
                      >
                        ↗
                      </a>
                    )}
                  </div>
                  {p.address && <span className="stops-addr">{p.address}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      {viewing && (
        <div className="stops-modal" role="dialog" aria-modal="true" aria-label="Itinerary" onClick={closePreview}>
          <div className="stops-modal-card" onClick={(e) => e.stopPropagation()}>
            {renderItinerary()}
            <div className="stops-modal-actions">
              <button type="button" onClick={shareFromPreview} aria-label="Share" title="Share">
                <IconShare />
              </button>
              <button type="button" onClick={downloadFromPreview} aria-label="Download" title="Download">
                <IconDownload />
              </button>
              <button type="button" className="ghost" onClick={closePreview} aria-label="Close" title="Close">
                <IconClose />
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Hidden copy of the card, drawn to a picture when Share or Download is pressed */}
      {points.length > 1 && (
        <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0, width: 420, pointerEvents: 'none' }}>
          {renderItinerary(captureRef)}
        </div>
      )}
    </section>
  );
}
