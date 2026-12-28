import { useEffect, useRef, useState } from 'react';
import { loadFamous } from '../services/famous.js';
import { cityKey, cityTitle, placeNote } from '../data/famousPlaces.js';
import { useI18n } from '../i18n/I18n.jsx';
import { placeFocus, placePhoto } from '../data/photos.js';
import Icon from './icons.jsx';
import { SHAPES } from './shapes.js';
import { CameraIcon } from './TripIdeas.jsx';
import './famous.css';

/**
 * The famous places of the city in the To box: [{ name, kind }]. Empty while loading, and when nothing is known.
 * search is false until the city is a real place: a half-typed name must not cost a Google search.
 */
export function useFamous(cityName, search) {
  const [found, setFound] = useState({ key: null, items: [] });
  const key = cityName ? cityKey(cityName) : null;

  useEffect(() => {
    if (!key || !search) return undefined;
    let cancelled = false;
    loadFamous(cityName)
      .then((items) => !cancelled && setFound({ key, items }))
      .catch(() => {}); // an extra: without it the app works as before
    return () => {
      cancelled = true;
    };
  }, [key, search]); // eslint-disable-line react-hooks/exhaustive-deps

  return { key, items: found.key === key ? found.items : [] };
}

/** "Red Fort (Lal Qila)" → "Red Fort": short names fit on the cards. */
const shortName = (name) => name.replace(/\s*\(.*\)$/, '').replace(/\p{L}{10,}/gu, softBreaks);

/** "Akshardham" → "Ak-shar-dham", with hyphens that only show where a long word does not fit on a narrow card. */
function softBreaks(word) {
  return word.replace(/([aeiou])([^aeiou]*?)((?:[cdgkpst]h|[^aeiou])(?=[aeiou]))/gi, '$1$2\u00AD$3');
}

/** The picture of a place: its photo, or a drawing of its kind. */
export function PlacePicture({ city, item }) {
  const photo = placePhoto(city, item.name);
  return photo ? (
    <img src={photo} alt="" draggable="false" loading="lazy" style={{ '--at': placeFocus(city, item.name) }} />
  ) : (
    <svg viewBox="0 0 32 32" fill="currentColor" fillRule="evenodd" aria-hidden="true">
      <path d={SHAPES[item.kind] || SHAPES.place} />
    </svg>
  );
}

/**
 * The famous places of a city as photo cards. A click adds the place to the plan, another click takes it out.
 * On the front page the seven stand in one row and the card under the mouse opens; beside the map and on phones the
 * row is a slider (famous.css).
 */
export default function FamousPlaces({ city, items, isAdded, onToggle, onCredits }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(null); // the place whose position is being looked up
  const rowRef = useRef(null);
  const [ends, setEnds] = useState({ start: true, end: false }); // which end of the slider is in view
  const count = items.filter(isAdded).length;
  const name = cityTitle(city);

  async function toggle(item) {
    if (busy) return;
    setBusy(item.name);
    await onToggle(item);
    setBusy(null);
  }

  function watchEnds() {
    const row = rowRef.current;
    const at = Math.abs(row.scrollLeft); // negative in right-to-left languages
    const next = { start: at < 8, end: at > row.scrollWidth - row.clientWidth - 8 };
    setEnds((old) => (old.start === next.start && old.end === next.end ? old : next));
  }

  // Two cards further, or back.
  function slide(way) {
    const row = rowRef.current;
    const step = row.children[1].offsetLeft - row.children[0].offsetLeft; // negative in right-to-left languages
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollBy({ left: way * 2 * step, behavior: calm ? 'auto' : 'smooth' });
  }

  return (
    <section className="famous" aria-label={t('placesIn', { n: items.length, city: name })}>
      <header>
        <h2>{t('placesIn', { n: items.length, city: name })}</h2>
        <span className="famous-count" aria-live="polite">
          {count > 0 && (
            <>
              <Icon name="check" size={12} /> {count} <span>{t('famousAdded')}</span>
            </>
          )}
        </span>
        {items.length > 3 && (
          <span className="famous-arrows">
            <button type="button" onClick={() => slide(-1)} disabled={ends.start} aria-label={t('slideBack')} title={t('slideBack')}><Icon name="next" size={12} /></button>
            <button type="button" onClick={() => slide(1)} disabled={ends.end} aria-label={t('slideNext')} title={t('slideNext')}><Icon name="next" size={12} /></button>
          </span>
        )}
      </header>
      <ul ref={rowRef} onScroll={watchEnds}>
        {items.map((item) => {
          const added = isAdded(item);
          const note = placeNote(item.name);
          return (
            <li key={item.name} className={added ? 'added' : undefined}>
              <button
                type="button"
                className="famous-row"
                aria-pressed={added}
                aria-busy={busy === item.name}
                title={`${item.name} · ${t(`kind_${item.kind}`)}`}
                onClick={() => toggle(item)}
              >
                <PlacePicture city={city} item={item} />
                <span className="famous-mark" aria-hidden="true">
                  <Icon name={added ? 'check' : 'plus'} size={13} />
                </span>
                <span className="famous-text">
                  <span className="famous-name">{shortName(item.name)}</span>
                  <span className="famous-more">
                    <span>{t(note || `kind_${item.kind}`)}</span>
                    <b><Icon name={added ? 'check' : 'plus'} size={12} /> {t(added ? 'placeAdded' : 'placeAdd')}</b>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {items.some((item) => placePhoto(city, item.name)) && (
        <footer>
          <button type="button" className="credit-link" onClick={onCredits}><CameraIcon /> <span>{t('photoCredits')}</span></button>
        </footer>
      )}
    </section>
  );
}
