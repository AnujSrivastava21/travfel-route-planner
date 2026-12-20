import { useEffect, useState } from 'react';
import { MODES } from '../data/modes.js';
import { fmtDur, fmtKm, clockAfter } from '../utils/format.js';
import './route-extras.css';
import './ui-extras.css';

/** Which filter tab each mode belongs to. */
const GROUP = { train: 'train', toytrain: 'train', flight: 'train', bus: 'bus', car: 'bus' };

/** Totals for a list of legs. */
function totals(legs) {
  return legs.reduce(
    (t, l) => ({ duration: t.duration + l.duration, distance: t.distance + l.distance, price: t.price + (l.price ?? 0) }),
    { duration: 0, distance: 0, price: 0 }
  );
}

/**
 * Results panel:
 *  - plain-language summary ("Fastest: Option 2 …")
 *  - tags on cards: Fastest, Cheapest, Fewest changes
 *  - filter tabs: All / Train / Bus
 *  - one card per option with a leg timeline; every chip explains itself on hover
 *  - hovering a card shows its stations/stops on the map (onHoverOption)
 *  - clicking an option highlights it on the map and shows its mode emoji
 *  - inline message when there are no routes
 */
export default function RouteList({ options, direct, selectedId, onSelect, onHoverOption, loading, from, to, departAt, highlight, priceHistory = [], revealCount = null, reduceMotion = false, filter = 'all', onFilter }) {

  if (loading) {
    return (
      <div className="results panel">
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    );
  }

  // Stats used for the tags and the summary sentence.
  const stats = options.map((o, idx) => {
    const t = totals(o.legs);
    return { o, t, changes: o.legs.length - 1, idx };
  });
  // Tabs: keep only the options that use the chosen mode (All keeps every option).
  // With Train or Bus chosen and an option clicked, show only that option. Otherwise show every option that uses the mode.
  const visible = stats.filter((s) => {
    if (filter === 'all') return true;
    if (selectedId && s.o.id !== selectedId) return false;
    return s.o.legs.some((l) => GROUP[l.mode] === filter);
  });
  const minDur = Math.min(...stats.map((s) => s.t.duration));
  const hasFares = options.some((o) => o.fare);
  const minPrice = Math.min(...stats.map((s) => s.t.price));
  const minChanges = Math.min(...stats.map((s) => s.changes));

  const fastest = stats.findIndex((s) => s.t.duration === minDur);

  // Legend highlight (train or bus): cards that use that group are lit, the rest are dimmed.
  const usesGroup = (opt) => opt.legs.some((l) => GROUP[l.mode] === highlight);
  const hitCount = highlight ? options.filter(usesGroup).length : 0;
  const hlColor = highlight ? MODES[highlight === 'bus' ? 'bus' : 'train'].color : null;
  const cheapest = stats.findIndex((s) => s.t.price === minPrice);

  function tagsFor(s) {
    const tags = [];
    if (s.t.duration === minDur) tags.push({ key: 'fast', label: 'Fastest' });
    if (hasFares && s.t.price === minPrice) tags.push({ key: 'cheap', label: 'Cheapest' });
    if (s.changes === minChanges) tags.push({ key: 'few', label: 'Fewest changes' });
    return tags;
  }

  return (
    <div className="results panel">
      {/* Ticket header */}
      <div className="ticket-head" title="Your trip">
        <div className="ticket-route">
          <span className="pin-dot green" /> {from?.name} <span className="arrow">→</span> {to?.name} <span className="pin-dot red" />
        </div>
        <div className="ticket-sub">Route options between {from?.name} and {to?.name}</div>
      </div>

      {/* Road vs train totals */}
      {direct?.road && (
        <div className="summary-grid">
          <div className="summary-item" title="Approximate time and distance by road">
            <div className="label">🛣️ By road</div>
            <div className="value"><CountValue value={direct.road.duration} format={fmtDur} still={reduceMotion} /></div>
            <div className="sub">{fmtKm(direct.road.distance)}</div>
          </div>
          {direct.train && (
            <div className="summary-item" title="Fastest all-train option">
              <div className="label">🚆 By train</div>
              <div className="value"><CountValue value={direct.train.duration} format={fmtDur} still={reduceMotion} /></div>
              <div className="sub">{fmtKm(direct.train.distance)}</div>
            </div>
          )}
        </div>
      )}

      {/* Price history for this route, from earlier live searches */}
      {priceHistory.length > 0 && (
        <div className="price-history" title="Lowest total fare found on each live search for this route">
          <b>📈 Price history:</b> lowest ₹{Math.min(...priceHistory.map((h) => h.price))} · last ₹{priceHistory[0].price}
          {priceHistory[0].estimated ? ' (est.)' : ''} · {priceHistory.length} search{priceHistory.length === 1 ? '' : 'es'}
          <div className="ph-list">
            {priceHistory.slice(0, 5).map((h) => (
              <span key={h.at} className="ph-chip" title={`Searched ${new Date(h.at).toLocaleString('en-IN')} for ${h.departAt}`}>
                ₹{h.price} · {new Date(h.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* No routes: explain instead of showing a blank panel */}
      {!options.length && (
        <div className="empty-state">
          <div className="big">🧭</div>
          <strong>No routes yet for {from?.name} → {to?.name}</strong>
          <div>Try another pair of cities, or pick a city from the list.</div>
        </div>
      )}

      {/* Plain-language summary */}
      {options.length > 0 && (
        <div className="plain-summary">
          <b>Fastest:</b> Option {fastest + 1}, {fmtDur(stats[fastest].t.duration)}
          {hasFares ? `, ₹${stats[fastest].t.price}` : ''}, {stats[fastest].changes} change{stats[fastest].changes === 1 ? '' : 's'}.{' '}
          {hasFares && <><b>Cheapest:</b> Option {cheapest + 1}, ₹{stats[cheapest].t.price}.</>}
        </div>
      )}

      {/* Legend highlight banner */}
      {highlight && options.length > 0 && (
        <div className="hl-banner" style={{ borderColor: hlColor }}>
          {highlight === 'bus' ? '🚌 Bus' : '🚆 Train'}: {hitCount} of {options.length} option{options.length === 1 ? '' : 's'} use {highlight === 'bus' ? 'a bus' : 'a train'}.
          <span className="hl-hint"> Click the legend again to clear.</span>
        </div>
      )}

      {/* Filter tabs */}
      {options.length > 0 && (
        <div className="filter-tabs">
          {[
            ['all', 'All', '🗺️', 'Show every leg'],
            ['train', 'Train', '🚆', 'Show only train legs'],
            ['bus', 'Bus', '🚌', 'Show only bus legs'],
          ].map(([key, label, icon, tip]) => (
            <button key={key} className={filter === key ? 'on' : ''} onClick={() => onFilter?.(key)} title={tip}>
              {icon} {label}
            </button>
          ))}
        </div>
      )}

      {/* Hint when a tab is combined with a clicked option */}
      {filter !== 'all' && selectedId && visible.length > 0 && (
        <div className="hl-hint">Showing {filter} legs of the selected option only. Click it again to see all {filter} routes.</div>
      )}

      {/* Option cards */}
      {options.length > 0 && visible.length === 0 && (
        <div className="empty-state">
          <div className="big">{filter === 'bus' ? '🚌' : '🚆'}</div>
          <strong>No {filter} routes here</strong>
          <div>Pick another option, or choose All to see every option.</div>
        </div>
      )}
      {visible.map(({ o: opt, t: all, changes, idx }) => {
        const active = opt.id === selectedId;
        // Stop-by-stop reveal applies only to the selected option.
        const limit = active && revealCount !== null ? revealCount : Infinity;
        const shown = opt.legs
          .map((leg, idx) => ({ leg, idx }))
          .filter(({ leg, idx }) => idx < limit && (filter === 'all' || GROUP[leg.mode] === filter));

        // Timeline clock: leg 1 starts at startTime; each next leg starts after the layover.
        // Start from the chosen departure time (falls back to the option's own start time).
        const startAt = departAt || opt.startTime;
        let clock = startAt;
        const times = opt.legs.map((leg) => {
          const depart = clock;
          const arrive = clockAfter(depart, leg.duration);
          clock = clockAfter(arrive, opt.layoverMins);
          return { depart, arrive };
        });

        return (
          <button
            key={opt.id}
            className={`route-card ${active ? 'active' : ''} ${highlight ? (usesGroup(opt) ? 'hl-match' : 'hl-dim') : ''}`}
            style={highlight && usesGroup(opt) ? { boxShadow: `0 0 0 3px ${hlColor}` } : undefined}
            onClick={() => onSelect(active ? null : opt.id)}
            onMouseEnter={() => onHoverOption?.(opt)}
            onMouseLeave={() => onHoverOption?.(null)}
            title="Click to highlight this route on the map. Hover to see its stations and bus stops."
          >
            <div className="route-head">
              <strong>
                🧭 Option {idx + 1} · {opt.title}
                {tagsFor({ t: all, changes }).map((tag) => (
                  <span key={tag.key} className={`tag ${tag.key}`}>{tag.label}</span>
                ))}
              </strong>
              {opt.fare && (
                <span className="price" title={opt.fare.estimated ? 'Estimated total: bus fares are distance × rate in .env. Not a real fare.' : 'Total fare for all legs, from Google'}>
                  ₹{all.price}{opt.fare.estimated ? ' (est.)' : ''}
                </span>
              )}
            </div>
            <div className="route-meta">
              <span title="Total travel time, including waiting between legs">⏱ {fmtDur(all.duration)}</span> &nbsp;·&nbsp;
              <span title="Total distance covered">📏 {fmtKm(all.distance)}</span> &nbsp;·&nbsp;
              <span title="How many times you change vehicle">🔁 {changes} change{changes === 1 ? '' : 's'}</span> &nbsp;·&nbsp;
              <span title="Time you leave the first city">🕕 Start {startAt}</span>
            </div>

            <div className="timeline">
              {shown.length === 0 && <div className="empty">No {filter} leg in this option.</div>}
              {shown.map(({ leg, idx }) => {
                const mode = MODES[leg.mode];
                const t = times[idx];
                return (
                  <div key={idx} className="leg-row">
                    <div className="leg-icon" style={{ borderColor: mode.color }} title={`${mode.label}: ${modeHelp(leg.mode)}`}>
                      {mode.icon}
                    </div>
                    <div className="leg-body">
                      <div className="leg-title">
                        <span className="mode-tag" style={{ background: mode.color }} title={modeHelp(leg.mode)}>{mode.label}</span>
                        {leg.from} → {leg.to}
                      </div>
                      <div className="leg-operator" title="Who runs this leg">{leg.operator}</div>
                      <div className="leg-times">
                        <span title="Departure time">🕕 {t.depart}</span> &nbsp;→&nbsp;
                        <span title="Arrival time">🏁 {t.arrive}</span>
                      </div>
                      <div className="chips">
                        <span title="Time spent travelling on this leg">⏱ {fmtDur(leg.duration)}</span>
                        <span title="Distance covered on this leg">📏 {fmtKm(leg.distance)}</span>
                        <span title="Stops between the two cities">🚏 {leg.stops} stops</span>
                        {leg.price != null && (
                          <span title={leg.priceEstimated ? 'Estimated bus fare (distance × rate in .env). Not a real fare.' : 'Fare for this leg, from Google'}>
                            💰 ₹{leg.price}{leg.priceEstimated ? ' (est.)' : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {filter === 'all' &&
                opt.legs.slice(0, -1).map((leg, idx) => idx + 1 < limit && (
                  <div key={`lay-${idx}`} className="layover" title="Time you wait before the next vehicle">
                    ⏳ Change at {leg.to} · wait {opt.layoverMins}m
                  </div>
                ))}
            </div>

            {active && (
              <div className="selected-emojis">
                {opt.legs.map((leg, j) => (
                  <span key={j} title={MODES[leg.mode].label}>{MODES[leg.mode].icon}</span>
                ))}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Counts a number up from 0 when it appears. Shows the final value straight away when `still` is set. */
function CountValue({ value, format, still }) {
  const [shown, setShown] = useState(still ? value : 0);
  useEffect(() => {
    if (still) {
      setShown(value);
      return undefined;
    }
    const start = performance.now();
    let frame;
    const step = (now) => {
      const t = Math.min((now - start) / 700, 1);
      setShown(value * (1 - Math.pow(1 - t, 3))); // ease-out cubic
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, still]);
  return format(Math.round(shown));
}

/** Plain-language help shown on hover for each mode. */
function modeHelp(mode) {
  switch (mode) {
    case 'train': return 'Travels on railway tracks between stations';
    case 'toytrain': return 'Narrow-gauge mountain railway, slow but scenic';
    case 'bus': return 'Road coach that stops at bus stands';
    case 'car': return 'Private or shared car on the road';
    case 'flight': return 'Flies between airports';
    default: return '';
  }
}
