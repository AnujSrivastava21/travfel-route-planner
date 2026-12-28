import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { fetchSights } from '../services/routeApi.js';
import { loadFamous, locateFamous } from '../services/famous.js';
import { distanceToPathKm, haversineKm } from '../utils/geo.js';
import { decodePolyline } from '../utils/polyline.js';
import { fmtDur, fmtKm } from '../utils/format.js';
import { elementToPng } from '../utils/elementImage.js';
import { useI18n } from '../i18n/I18n.jsx';
import CompareRoutes from './CompareRoutes.jsx';
import { placePhoto } from '../data/photos.js';
import Icon from './icons.jsx';
import './stops.css';

const MAX_QUERIES = 6;

// A place counts as "not on your route" when it is further from the route line than this share of the trip,
// but never less than FAR_MIN_KM or more than FAR_MAX_KM. Delhi to Agra (about 180 km) allows about 18 km.
const FAR_SHARE = 0.1;
const FAR_MIN_KM = 10;
const FAR_MAX_KM = 50;

/** Stable id for a place, so the same place is recognised across searches. */
export const placeId = (p) => `${p.name}|${p.lat}|${p.lng}`;

/** The distance of a new trip counts up to its value. */
function CountKm({ km }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(km);
      return undefined;
    }
    const first = from.current;
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = Math.min(1, Math.max(0, now - began) / 700);
      from.current = first + (km - first) * (1 - (1 - part) ** 3);
      setShown(from.current);
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [km]);
  return fmtKm(shown === km ? km : Math.round(shown));
}

/**
 * Route builder: the route runs From → stops → To. Search for places, then click one to add it.
 * The parent puts each new stop where it adds the least distance. Click a stop again to remove it.
 */
export default function StopsPanel({ from, to, stops = [], places = [], fromLocal = [], toLocal = [], onAdd, onAddAt, onAddLocal, onRemoveLocal, onRemove, getLink, onToast, road, roadLoading = false, roadError = null }) {
  const [text, setText] = useState('');
  const [groups, setGroups] = useState([]); // [{ query, places, error }]
  const [loading, setLoading] = useState(false);
  const [shareError, setShareError] = useState(null);
  const [linkText, setLinkText] = useState(null); // the link to copy by hand, when the browser blocks copying
  const [viewing, setViewing] = useState(false); // View Itinerary is open
  const [comparing, setComparing] = useState(false);
  const [askFar, setAskFar] = useState(null); // id of the far place the user is being asked about, if any
  const inputRef = useRef(null);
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
  // Tourist places near each row, loaded when its arrow is opened. Keyed by 'from', 'to' or the stop's id.
  const [sights, setSights] = useState({}); // { [rowKey]: { loading, places, error } }
  const [openStop, setOpenStop] = useState(null); // the stop whose dropdown is open, if any
  function loadSights(rowKey, name) {
    const known = sights[rowKey];
    if (known && !known.error) return; // a failed search is tried again when the arrow is reopened
    const put = (value) => setSights((s) => ({ ...s, [rowKey]: value }));
    put({ loading: true, places: [], error: null });
    loadFamous(name)
      .then((list) => put({ loading: false, places: list, error: null }))
      .catch((err) => put({ loading: false, places: [], error: err.message }));
  }

  // The choices under a row (at most 7): tourist places only. City and town names are left out, and so are places already on the route.
  function touristOptions(rowKey) {
    const here = new Set(localsOf(rowKey).map((l) => l.name));
    const cityNames = new Set(
      [from?.name, to?.name, ...stops.map((s) => s.name), ...places.map((p) => p.name)].filter(Boolean)
    );
    const seen = new Set();
    return (sights[rowKey]?.places || []).filter((p) => {
      const id = placeId(p);
      if (here.has(p.name) || isAdded(p) || isCity(p) || cityNames.has(p.name) || seen.has(id)) return false;
      seen.add(id);
      return true;
    }).slice(0, 7);
  }

  // Search as you type: when you pause for a moment, the places are looked up. No Find button needed.
  useEffect(() => {
    const queries = text.split(',').map((q) => q.trim()).filter(Boolean).slice(0, MAX_QUERIES);
    if (!queries.length) {
      setLoading(false);
      setGroups([]);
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

  // The route line: the road when Google gave one, otherwise straight lines between the points.
  const routePath = useMemo(
    () => (road?.encodedPath ? decodePolyline(road.encodedPath) : [from, ...stops, to].map((p) => [p.lat, p.lng])),
    [road, from, to, stops]
  );
  const farLimitKm = Math.min(FAR_MAX_KM, Math.max(FAR_MIN_KM, haversineKm(from, to) * FAR_SHARE));
  // How far a place is from the route in km when it is too far to be on the way, otherwise null.
  function farKm(p) {
    if (p.lat == null || p.lng == null || isAdded(p)) return null;
    const away = distanceToPathKm(p, routePath);
    return away > farLimitKm ? away : null;
  }

  function clearSearch() {
    setText('');
    setGroups([]);
    setAskFar(null);
  }

  function addPlace(p) {
    clearSearch(); // hide the results once a place is picked
    if (isCity(p) || !stops.length) onAdd(p); // a city becomes a stop on the route
    else onAddLocal(p); // a local place: attach it to the nearest row by coordinates
  }

  // A click on a search result: removes an added place, asks first about a far one, adds any other.
  function pickPlace(p) {
    const owner = ownerOf(p);
    if (owner || isAdded(p)) {
      clearSearch();
      if (owner) onRemoveLocal(owner, placeId(p));
      else onRemove(placeId(p));
    } else if (farKm(p) != null) setAskFar(placeId(p));
    else addPlace(p);
  }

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

  // Share a link to this trip: the share sheet on phones and tablets, otherwise the link is copied.
  async function shareLink() {
    const url = getLink();
    setLinkText(null);
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title: `${from.name} → ${to.name}`, url });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return; // the user closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      onToast(t('linkCopied'));
    } catch {
      setLinkText(url); // copying is blocked: show the link, so it can be copied by hand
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
                  {isStart && <span className="dot" style={{ background: '#1c8a4b' }} />}
                  {!isStart && !isEnd && <span className="stops-num">{idx}</span>}
                  {isEnd && <span className="dot end" style={{ background: '#cf3327' }} />} {p.name}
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

  // The places to visit in the cities of the trip, in driving order.
  const chosen = points.flatMap((p, i) => localsOf(i === 0 ? 'from' : i === points.length - 1 ? 'to' : stops[i - 1].id).map((l) => ({ name: l.name, city: p.name })));
  const chosenPhotos = chosen.map((c) => placePhoto(c.city, c.name)).filter(Boolean);

  return (
    <section className="stops-panel" aria-label="Route with stops">
      <div className="stops-head">
        <h3 className="sr-only">{t('yourRoute')}</h3>
        {/* While a stop is added or removed the old figures stay, a little faded, until the new ones come */}
        {road ? (
          <p className={`stops-route${roadLoading ? ' old' : ''}`} aria-busy={roadLoading}>
            <strong><CountKm km={road.distance} /></strong> <span>{fmtDur(road.duration)}</span>
          </p>
        ) : roadLoading ? (
          <p className="stops-wait"><span className="sr-only">{t('routeLoading')}</span><i /><i /></p>
        ) : (
          <p className="stops-route plain">Straight line: {roadError || 'no road route found'}</p>
        )}
      </div>

      {chosen.length > 0 && (
        <div className="stops-chosen">
          {chosenPhotos.length > 0 && (
            <span className="stops-photos" aria-hidden="true">
              {chosenPhotos.slice(0, 3).map((src) => <img key={src} src={src} alt="" />)}
            </span>
          )}
          <p>
            <strong>{chosen.length === 1 ? t('placeAddedOne') : t('placesAdded', { n: chosen.length })}</strong>
            <span>{chosen.map((c) => c.name.replace(/\s*\(.*\)$/, '')).join(', ')}</span>
          </p>
        </div>
      )}

      <ol className="stops-order">
        {points.map((p, idx) => {
          const isFrom = idx === 0;
          const isTo = idx === points.length - 1;
          const stop = !isFrom && !isTo ? stops[idx - 1] : null;
          // Every row (From, each stop, To) has its own dropdown of attached places.
          const rowKey = isFrom ? 'from' : isTo ? 'to' : stop.id;
          const rowLocals = localsOf(rowKey);
          const rowSights = sights[rowKey];
          const options = openStop === rowKey ? touristOptions(rowKey) : [];
          return (
            <Fragment key={`${p.name}-${idx}`}>
              <li className={isFrom || isTo ? 'stops-end' : undefined}>
                {isFrom && <span className="dot" style={{ background: '#1c8a4b' }} />}
                {stop && <span className="stops-num">{idx}</span>}
                {isTo && <span className="dot end" style={{ background: '#cf3327' }} />} {p.name}
                <button
                  type="button"
                  className={`stops-arrow${openStop === rowKey ? ' open' : ''}`}
                  aria-expanded={openStop === rowKey}
                  aria-label={`Places in ${p.name}`}
                  title={`Places in ${p.name}`}
                  onClick={() => {
                    if (openStop === rowKey) {
                      setOpenStop(null);
                      return;
                    }
                    setOpenStop(rowKey);
                    loadSights(rowKey, p.name);
                  }}
                >
                  {rowLocals.length > 0 && <span className="stops-count">{rowLocals.length}</span>}
                </button>
                {stop && (
                  <button type="button" className="stops-x" onClick={() => onRemove(stop.id)} aria-label={`Remove ${stop.name}`}>
                    <Icon name="close" size={11} />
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
                        <Icon name="close" size={11} />
                      </button>
                    </div>
                  ))}
                  {rowSights?.loading && <div className="stops-empty">{t('searching')}</div>}
                  {rowSights?.error && <div className="stops-error">{rowSights.error}</div>}
                  {rowSights && !rowSights.loading && !rowSights.error && !options.length && !rowLocals.length && (
                    <div className="stops-empty">{t('noPlaces')}</div>
                  )}
                  {options.map((o) => (
                    <button
                      key={`sight-${placeId(o)}`}
                      type="button"
                      className="stops-pick"
                      onClick={async () => {
                        try {
                          const { lat, lng, address } = await locateFamous(o, p);
                          onAddLocal({ name: o.name, address, lat, lng }, rowKey);
                        } catch {
                          onToast(t('famousFail', { place: o.name }));
                        }
                      }}
                      title={o.address || o.name}
                    >
                      + {o.name}
                    </button>
                  ))}
                </li>
              )}
              {!isTo && !(roadLoading && !road) && (
                <li className="stops-leg">
                  ↓ {fmtKm(legKm(idx))}
                  {legs ? ` · ${fmtDur(legs[idx].duration)}` : ' (straight)'}
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>

      <form onSubmit={(e) => e.preventDefault()} className="stops-form">
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setAskFar(null);
          }}
          placeholder={t('addStop')}
          title={t('stopsPlaceholder')}
          aria-label={t('stopsPlaceholder')}
        />
      </form>
      <p className={`stops-hint${loading ? ' busy' : ''}`}>{loading ? t('searching') : t('stopsHint', { n: MAX_QUERIES })}</p>

      {groups.map((g, gi) => (
        <div key={`${g.query}-${gi}`} className="stops-group">
          <div className="stops-query">{g.query}</div>
          {g.error && <div className="stops-error">{g.error}</div>}
          {!g.error && g.places.length === 0 && <div className="stops-empty">{t('noPlaces')}</div>}
          {g.places.length > 0 && (
            <ul>
              {g.places.slice(0, 4).map((p, i) => {
                const away = farKm(p);
                return (
                <li key={`${p.name}-${i}`}>
                  <div className="stops-row">
                    <button
                      type="button"
                      className={`stops-pick${isAdded(p) ? ' on' : ''}`}
                      onClick={() => pickPlace(p)}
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
                        <Icon name="external" size={12} />
                      </a>
                    )}
                  </div>
                  {p.address && <span className="stops-addr">{p.address}</span>}
                  {away != null && askFar !== placeId(p) && (
                    <span className="stops-far-tag"><Icon name="warning" size={13} /> {t('farTag', { km: fmtKm(away) })}</span>
                  )}
                  {away != null && askFar === placeId(p) && (
                    <div className="stops-far" role="alert">
                      <p><Icon name="warning" size={13} /> {t('farText', { place: p.name, km: fmtKm(away) })}</p>
                      <div className="stops-far-actions">
                        <button
                          type="button"
                          onClick={() => {
                            clearSearch();
                            inputRef.current?.focus();
                          }}
                        >
                          {t('farOther')}
                        </button>
                        <button type="button" className="ghost" onClick={() => addPlace(p)}>
                          {t('farAdd')}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
                );
              })}
            </ul>
          )}
        </div>
      ))}
      <div className="stops-actions">
        <button type="button" className="stops-share" onClick={viewImage} title={t('planTitle')}>
          <span className="act"><Icon name="plan" size={20} /></span> {t('actPlan')}
        </button>
        <button type="button" className="stops-share" onClick={shareLink} title={t('shareLink')}>
          <span className="act"><Icon name="share" size={20} /></span> {t('actShare')}
        </button>
        <button type="button" className="stops-share near-compare" onClick={() => setComparing(true)} title={t('compareOpen')}>
          <span className="act"><Icon name="compare" size={20} /></span> {t('actCompare')}
        </button>
      </div>
      {linkText && (
        <input className="stops-link" readOnly value={linkText} aria-label={t('linkManual')} title={t('linkManual')} onFocus={(e) => e.target.select()} autoFocus />
      )}
      {shareError && <div className="stops-error">{shareError}</div>}

      {comparing && <CompareRoutes from={from} to={to} onClose={() => setComparing(false)} />}
      {viewing && (
        <div className="stops-modal" role="dialog" aria-modal="true" aria-label="Itinerary" onClick={closePreview}>
          <div className="stops-modal-card" onClick={(e) => e.stopPropagation()}>
            {renderItinerary()}
            <div className="stops-modal-actions">
              <button type="button" onClick={shareFromPreview} aria-label="Share" title="Share">
                <Icon name="share" size={20} />
              </button>
              <button type="button" onClick={downloadFromPreview} aria-label="Download" title="Download">
                <Icon name="download" size={20} />
              </button>
              <button type="button" className="ghost" onClick={closePreview} aria-label="Close" title="Close">
                <Icon name="close" size={18} />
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
