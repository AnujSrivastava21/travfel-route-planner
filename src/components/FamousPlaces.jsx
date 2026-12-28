import { useEffect, useState } from 'react';
import { loadFamous } from '../services/famous.js';
import { cityKey } from '../data/famousPlaces.js';
import { useI18n } from '../i18n/I18n.jsx';
import './famous.css';

// Solid silhouettes on a 32 × 32 grid, all standing on the same ground line. The label of a kind is kind_… in strings.js.
const SHAPES = {
  fort: 'M3 28V11h3v2h2v-2h3v5h2v-2h2v2h2v-2h2v2h2v-5h3v2h2v-2h3v17H19v-5a3 3 0 0 0-6 0v5z',
  monument: 'M5 28V9h2V6h4V4h10v2h4v3h2v19h-7V17a4 4 0 0 0-8 0v11z',
  mosque: 'M4 28V10l1.5-3L7 10v8h2c0-5 4-6 7-11 3 5 7 6 7 11h2v-8l1.5-3 1.5 3v18h-9v-4a3 3 0 0 0-6 0v4z',
  dargah: 'M15 3h1l4 2-4 2v2c6 2 9 6 8 11h4v8h-9v-4a3 3 0 0 0-6 0v4H4v-8h4c-1-5 1-9 7-11z',
  temple: 'M15 3h1l4 1.5-4 1.5v2c3 2 4 6 4.5 10H23v3h2v4h2v3h-8v-4a3 3 0 0 0-6 0v4H5v-3h2v-4h2v-3h2.5C12 14 13 10 15 8z',
  lotus: 'M16 6c3 4 4 9 3.5 14 2-3 4-5 7-6-.5 5-2.5 9-6 11 2 0 5-.5 8.5-3-2 4-6 6-13 6S5 26 3 22c3.5 2.5 6.5 3 8.5 3-3.5-2-5.5-6-6-11 3 1 5 3 7 6C12 15 13 10 16 6z',
  gurdwara: 'M15 3h1l4 2-4 2v2c5 2 8 5 7 10h4v9h-8v-4a3 3 0 0 0-6 0v4H5v-9h4c-1-5 1-8 6-10z',
  tower: 'M13.5 5L16 3l2.5 2 .3 5h1v1.5H19l.4 6h1V19h-.8l.5 6H23v3H9v-3h2.9l.5-6h-.8v-1.5h1l.4-6h-.8V10h1z',
  palace: 'M3 28V18h4v-5h4V8c0-2 3-3 5-5 2 2 5 3 5 5v5h4v5h4v10h-4v-5h-3v5h-3v-6h-6v6h-3v-5H7v5z',
  tomb: 'M2 28V9l1-2 1 2v15h4v-8h3c-1-5 3-6 5-11 2 5 6 6 5 11h3v8h4V9l1-2 1 2v19H19v-5a3 3 0 0 0-6 0v5z',
  stupa: 'M15 3h2v5l2 2h-2c6 1 9 6 9 11h2v3h2v4H2v-4h2v-3h2c0-5 3-10 9-11h-2l2-2z',
  church: 'M15 3h2v3h3v2h-3v3l5 5v3l6 3v6h-9v-4a3 3 0 0 0-6 0v4H4v-6l6-3v-3l5-5V8h-3V6h3z',
  museum: 'M16 4l12 6v3H4v-3zM6 15h4v8H6zM14 15h4v8h-4zM22 15h4v8h-4zM4 25h24v3H4z',
  bridge: 'M2 22v-3c5-1 7-5 7-12h3c0 5 2 8 4 8s4-3 4-8h3c0 7 2 11 7 12v3h-7v6h-3v-6h-8v6H9v-6z',
  lake: 'M2 12c3-3 6-3 9 0s6 3 9 0 6-3 10 0v4c-4-3-7-3-10 0s-6 3-9 0-6-3-9 0zM2 21c3-3 6-3 9 0s6 3 9 0 6-3 10 0v4c-4-3-7-3-10 0s-6 3-9 0-6-3-9 0z',
  falls: 'M4 5h7v14c0 1-2 1-2 0V9H4zM28 5h-7v14c0 1 2 1 2 0V9h5zM13 5h2v15h-2zM17 5h2v15h-2zM2 23c3-3 6-3 9 0s6 3 9 0 6-3 10 0v4c-4-3-7-3-10 0s-6 3-9 0-6-3-9 0z',
  ghat: 'M4 5h6v4h5v4h5v4h5v4h3v2H4zM2 25.5h28V28H2z',
  beach: 'M5 15C6 8 11 5 16 5s10 3 11 10c-2-1.5-4-1.5-5.5 0-1.2-1.2-2.8-1.5-4.5-1.2V25h10v3H4v-3h11V13.8c-1.7-.3-3.3 0-4.5 1.2-1.5-1.5-3.5-1.5-5.5 0z',
  garden: 'M16 3c4 0 6 3 6 5.5 3 .5 5 3 5 6 0 4-3 6.5-7 6.5h-2.5v4H22v3H10v-3h4.5v-4H12c-4 0-7-2.5-7-6.5 0-3 2-5.5 5-6C10 6 12 3 16 3z',
  hill: 'M2 27L12 9l5 8 3-5 10 15z',
  cave: 'M3 28C3 14 9 6 17 6c7 0 12 9 12 22h-7c0-7-2-11-6-11s-6 4-6 11z',
  market: 'M10 11V9a6 6 0 0 1 12 0v2h5l1 17H4l1-17zM13 11h6V9a3 3 0 0 0-6 0z',
  place: 'M16 3a9 9 0 0 1 9 9c0 6-9 17-9 17S7 18 7 12a9 9 0 0 1 9-9zM16 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
};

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

/** The card under the search box. A click on a row adds the place to the plan, another click takes it out. */
export default function FamousPlaces({ city, items, isAdded, onToggle, onClose }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(null); // the place whose position is being looked up
  const count = items.filter(isAdded).length;

  async function toggle(item) {
    if (busy) return;
    setBusy(item.name);
    await onToggle(item);
    setBusy(null);
  }

  return (
    <section className="famous" aria-label={t('famousIn', { city })}>
      <header>
        <div>
          <h2>{t('famousIn', { city })}</h2>
          <p aria-live="polite">{count ? t('famousAdded', { n: count }) : t('famousHint')}</p>
        </div>
        <button type="button" className="famous-close" onClick={onClose} aria-label={t('close')} title={t('close')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>
      <ul>
        {items.map((item) => {
          const added = isAdded(item);
          return (
            <li key={item.name}>
              <button type="button" className="famous-row" aria-pressed={added} aria-busy={busy === item.name} onClick={() => toggle(item)}>
                <span className="famous-stamp">
                  <svg viewBox="0 0 32 32" fill="currentColor" fillRule="evenodd" aria-hidden="true">
                    <path d={SHAPES[item.kind] || SHAPES.place} />
                  </svg>
                </span>
                <span className="famous-text">
                  <strong>{item.name}</strong>
                  <span>{t(`kind_${item.kind}`)}</span>
                </span>
                <span className="famous-mark" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={added ? 'M5 12.5l4.5 4.5L19 7.5' : 'M12 5v14M5 12h14'} />
                  </svg>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
