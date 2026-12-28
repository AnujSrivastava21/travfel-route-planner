import { Fragment, useState } from 'react';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { nearbyText } from './nearbyText.js';
import './NearbyList.css';

/** The part of an address that tells two places with the same name apart: without the state, PIN code and country. */
const shortAddress = (address = '') => address.replace(/,\s*[^,]*\d{6}(,\s*India)?$/, '').replace(/,\s*India$/, '');

/**
 * The places that were found: petrol, food, hotels or EV charging along the road.
 * The places are grouped by section of the trip (Prayagraj → Banda, Banda → Jhansi), in driving order.
 */
export default function NearbyList({ nearby, focus, onShow, isStop, onAdd, onRemove }) {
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
    <section className="trip-tools" aria-label={t('toolsTitle')}>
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
