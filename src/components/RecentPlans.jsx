import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { daysAgo, KEEP_DAYS } from '../utils/recentPlans.js';
import { canAnimate } from '../utils/drawRoute.js';
import { useI18n } from '../i18n/I18n.jsx';
import Icon from './icons.jsx';
import './stops.css'; // the same card style as "Your route"
import './recent.css';

const FLIGHT_MS = 950;
const TICK_MS = 1500;
const AROUND_LIST = 120; // the end of the search card, a gap, the title of the list and the space below it

/** A small card with the trip's name flies from the Search button into the Recent plans button. Returns the animation. */
function flyInto(button, label) {
  const from = document.querySelector('.search-btn')?.getBoundingClientRect();
  const to = button.getBoundingClientRect();
  if (!from?.width || !to.width) return null; // one of them is not on screen
  const card = Object.assign(document.createElement('div'), { className: 'recent-fly', textContent: label });
  card.setAttribute('aria-hidden', 'true');
  button.closest('.app').append(card);
  const x = (box) => box.left + box.width / 2;
  const y = (box) => box.top + box.height / 2;
  const at = (px, py, scale) => `translate(${px}px, ${py}px) translate(-50%, -50%) scale(${scale})`;
  const flight = card.animate(
    [
      { transform: at(x(from), y(from), 0.7), opacity: 0 },
      { transform: at(x(from), y(from) - 26, 1.05), opacity: 1, offset: 0.3, easing: 'cubic-bezier(.5, 0, .8, .6)' },
      { transform: at(x(to), y(to) - 14, 0.45), opacity: 1, offset: 0.92 },
      { transform: at(x(to), y(to), 0.3), opacity: 0 },
    ],
    { duration: FLIGHT_MS, easing: 'ease-out' }
  );
  const remove = () => card.remove();
  flight.finished.then(remove, remove);
  return flight;
}

/**
 * The recent trips, newest first, folded into a small button until it is clicked. Tap a trip to open it again.
 * Star a trip to keep it, rename it with ✎.
 *   saved : { at, time, label } of the last save, to show it. label is the name of a new trip, or null when a place was added to one.
 */
export default function RecentPlans({ plans, onOpen, onRemove, onStar, onRename, warning = null, saved = null }) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [ticked, setTicked] = useState(false); // the clock is a tick for a moment after a save
  const [room, setRoom] = useState(null); // the height left for the list under the search card
  const panelRef = useRef(null);
  const buttonRef = useRef(null);
  const { t } = useI18n();

  // A save folds the list and shows where the trip went.
  useEffect(() => {
    if (!saved || Date.now() - saved.time > 2000 || !buttonRef.current) return undefined;
    setOpen(false);
    let timer;
    const tick = () => {
      setTicked(true);
      timer = setTimeout(() => setTicked(false), TICK_MS);
    };
    const flight = saved.label && canAnimate() ? flyInto(buttonRef.current, saved.label) : null;
    if (flight) flight.onfinish = tick;
    else tick();
    return () => {
      flight?.cancel();
      clearTimeout(timer);
      setTicked(false);
    };
  }, [saved]);

  // The open list stays under the search card, which hides its extra parts meanwhile (redesign.css).
  useLayoutEffect(() => {
    if (!open) return undefined;
    function measure() {
      const bottoms = [...document.querySelectorAll('.search-btn, .trip-back')].map((el) => el.getBoundingClientRect().bottom);
      setRoom(Math.max(130, window.innerHeight - Math.max(0, ...bottoms) - AROUND_LIST));
    }
    function onDown(e) {
      if (!panelRef.current?.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key !== 'Escape' || e.target.closest('input')) return;
      setOpen(false);
      buttonRef.current?.focus();
    }
    measure();
    window.addEventListener('resize', measure);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', measure);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!plans.length) return null;

  function startEdit(p) {
    setEditingId(p.id);
    setDraft(p.name || '');
  }

  function finishEdit(id) {
    if (editingId !== id) return;
    setEditingId(null);
    onRename(id, draft);
  }

  function row(p) {
    const n = p.stops.length;
    const route = `${p.from.name} → ${p.to.name}`;

    if (editingId === p.id) {
      return (
        <li key={p.id}>
          <input
            className="recent-rename"
            value={draft}
            autoFocus
            maxLength={40}
            placeholder={route}
            aria-label={`Name for ${route}`}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => finishEdit(p.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') finishEdit(p.id);
              if (e.key === 'Escape') setEditingId(null);
            }}
          />
        </li>
      );
    }

    return (
      <li key={p.id}>
        <button type="button" className="recent-open" onClick={() => { setOpen(false); onOpen(p); }}>
          <span className="recent-route">{p.name || route}</span>
          <span className="recent-meta">
            {p.name ? `${route} · ` : ''}
            {n === 0 ? t('direct') : t('stopCount', { n })} · saved {daysAgo(p.savedAt)}
          </span>
        </button>
        <button
          type="button"
          className="recent-edit"
          onClick={() => startEdit(p)}
          aria-label={`Rename ${route}`}
          title={t('renameTrip')}
        >
          <Icon name="pencil" size={13} />
        </button>
        <button
          type="button"
          className={`recent-star${p.starred ? ' on' : ''}`}
          onClick={() => onStar(p.id)}
          aria-label={p.starred ? `Unstar ${route}` : `Star ${route}`}
          title={p.starred ? 'Important (click to unstar)' : 'Mark as important'}
        >
          <Icon name={p.starred ? 'star' : 'starEmpty'} size={16} />
        </button>
        <button type="button" className="stops-x" onClick={() => onRemove(p.id)} aria-label={`Remove ${route}`}>
          <Icon name="close" size={11} />
        </button>
      </li>
    );
  }

  return (
    <section
      ref={panelRef}
      aria-label="Recent plans"
      className={`stops-panel recent-panel folded${open ? ' peek' : ''}${ticked ? ' ticked' : ''}${warning ? ' full' : ''}`}
      style={open && room ? { '--room': `${room}px` } : undefined}
    >
      <div className="stops-head">
        <h3>
          <button ref={buttonRef} type="button" className="recent-fold" aria-expanded={open} aria-label={`${t('recentTitle')}: ${plans.length}`} title={warning || t('recentTitle')} onClick={() => setOpen(!open)}>
            <Icon key={ticked ? 'check' : 'clock'} name={ticked ? 'check' : 'clock'} size={17} /> <span className="recent-name">{t('recentTitle')}</span>
            <span key={plans.length} className="recent-count">{plans.length}</span>
            <svg className="recent-arrow" viewBox="0 0 10 6" width="10" height="6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M1 5l4-4 4 4" />
            </svg>
          </button>
        </h3>
        {open && <span className="stops-route">{t('keptDays', { n: KEEP_DAYS })}</span>}
      </div>

      {open && warning && <p className="recent-warning">{warning}</p>}

      {open && <ul className="stops-order recent-list">{plans.map(row)}</ul>}
    </section>
  );
}
