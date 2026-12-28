import { Fragment, useState } from 'react';
import { fmtKm } from '../utils/format.js';
import { useI18n } from '../i18n/I18n.jsx';
import Icon from './icons.jsx';
import './nearby.css';

/** The kinds of places, with their labels. Each kind has an icon of the same name in icons.jsx. */
const NEARBY_KINDS = { petrol: 'nearPetrol', food: 'nearFood', hotels: 'nearHotels', ev: 'nearEv' };

/** Where a place is, from the city nearest to it by road: "8 km before Banda", "12 km after Banda", "In Banda". */
export function nearbyText(t, place) {
  const km = Math.round(Math.abs(place.refKm));
  const where = km === 0 ? t('nearIn', { place: place.ref }) : t(place.refKm < 0 ? 'nearBefore' : 'nearAfter', { km: fmtKm(km), place: place.ref });
  // Said only when it matters: most places are right on the road.
  return place.offKm < 0.5 ? where : `${where} · ${t('nearOff', { km: fmtKm(place.offKm) })}`;
}

/** The part of an address that tells two places with the same name apart: without the state, PIN code and country. */
const shortAddress = (address = '') => address.replace(/,\s*[^,]*\d{6}(,\s*India)?$/, '').replace(/,\s*India$/, '');

/** Petrol, food, hotels and EV charging: a click searches along the road, another click hides them again. */
export function NearKinds({ nearby }) {
  const { t } = useI18n();
  const { kind, items, toggle, ready } = nearby;
  return (
    <div className="near-kinds" role="group" aria-label={t('toolsTitle')}>
      {Object.entries(NEARBY_KINDS).map(([key, label]) => (
        <button key={key} type="button" className={`kind-${key}${kind === key ? ' on' : ''}`} aria-pressed={kind === key} disabled={!ready} onClick={() => toggle(key)}>
          <span className="near-stamp"><Icon name={key} size={15} /></span>
          {t(label)}
          {kind === key && items.length > 0 && <em>{items.length}</em>}
        </button>
      ))}
    </div>
  );
}

/**
 * The places that were found: petrol, food, hotels or EV charging along the road.
 * The places are grouped by section of the trip (Prayagraj → Banda, Banda → Jhansi), in driving order.
 */
export default function TripTools({ nearby, focus, onShow, isStop, onAdd, onRemove }) {
  const { t } = useI18n();
  const [closed, setClosed] = useState([]); // sections the user has folded
  const { kind, items, sections, loading, error, partial } = nearby;
  if (!kind && !loading && !error) return null; // nothing was asked for yet

  function row(p) {
    const added = isStop(p);
    const shown = focus?.name === p.name && focus.lat === p.lat && focus.lng === p.lng;
    return (
      <li key={`${p.name}|${p.lat}|${p.lng}`}>
        <button type="button" className="near-info" aria-pressed={shown} title={t('nearShow', { place: p.name })} onClick={() => onShow({ ...p, kind })}>
          <strong>{p.name}</strong>
          <span className="near-where">{nearbyText(t, p)}</span>
          {p.address && <span className="near-address">{shortAddress(p.address)}</span>}
        </button>
        <a
          href={`https://www.google.com/maps/search/?${new URLSearchParams({ api: 1, query: p.name, ...(p.googleId && { query_place_id: p.googleId }) })}`}
          target="_blank"
          rel="noreferrer"
          aria-label={t('nearOpen', { place: p.name })}
          title={t('nearOpen', { place: p.name })}
        >
          <Icon name="external" size={13} />
        </a>
        <button
          type="button"
          className={added ? 'on' : ''}
          onClick={() => (added ? onRemove(p) : onAdd(p))}
          aria-label={t(added ? 'nearRemove' : 'nearAdd', { place: p.name })}
          title={t(added ? 'nearRemove' : 'nearAdd', { place: p.name })}
        >
          <Icon name={added ? 'check' : 'plus'} size={14} />
        </button>
      </li>
    );
  }

  return (
    <section className="stops-panel trip-tools" aria-label={t('toolsTitle')}>
      <div aria-live="polite">
        {loading && (
          <>
            <p className="sr-only">{t('searching')}</p>
            <div className="near-wait" aria-hidden="true"><i /><i /><i /></div>
          </>
        )}
        {error && <p className="near-status warn">{error}</p>}
        {partial && <p className="near-status warn">{t('nearPartial')}</p>}
        {kind && !loading && !error && items.length === 0 && <p className="near-status">{t('nearNone')}</p>}
      </div>

      {items.length > 0 && (
        <div className="near-list">
          {sections.map((name, i) => {
            const mine = items.filter((p) => p.section === i);
            const open = mine.length > 0 && !closed.includes(name);
            return (
              <Fragment key={name}>
                <button
                  type="button"
                  className="near-section"
                  aria-expanded={open}
                  disabled={!mine.length}
                  onClick={() => setClosed((list) => (open ? [...list, name] : list.filter((n) => n !== name)))}
                >
                  <span>{name}</span>
                  <span className="near-count">{mine.length}</span>
                </button>
                {open && <ul>{mine.map(row)}</ul>}
              </Fragment>
            );
          })}
        </div>
      )}
    </section>
  );
}
