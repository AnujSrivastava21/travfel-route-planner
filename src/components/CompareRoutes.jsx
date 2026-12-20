import { useEffect, useState } from 'react';
import { fetchRouteChoices } from '../services/routeApi.js';
import { fmtDur, fmtKm } from '../utils/format.js';
import { useI18n } from '../i18n/I18n.jsx';
import './compare.css';

/**
 * Two or three driving routes for the same From and To, side by side:
 * distance, time, tolls and the main road. Stops are not part of the comparison.
 */
export default function CompareRoutes({ from, to, onClose }) {
  const { t } = useI18n();
  const [routes, setRoutes] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchRouteChoices(from, to)
      .then((list) => {
        if (!cancelled) setRoutes(list);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [from, to]);

  const fastest = routes?.length ? Math.min(...routes.map((r) => r.duration)) : null;
  const shortest = routes?.length ? Math.min(...routes.map((r) => r.distance)) : null;

  function tollText(tolls) {
    if (!tolls.known) return t('tollUnknown');
    return tolls.amount ? `₹${tolls.amount}` : t('noTolls');
  }

  return (
    <div className="compare-modal" role="dialog" aria-modal="true" aria-label={t('compareTitle')} onClick={onClose}>
      <div className="compare-card" onClick={(e) => e.stopPropagation()}>
        <div className="compare-head">
          <h3>{t('compareTitle')}</h3>
          <span className="compare-route">
            {from.name} → {to.name}
          </span>
        </div>

        {!routes && !error && <p className="compare-note">{t('compareLoading')}</p>}
        {error && <p className="compare-error">{error}</p>}
        {routes && routes.length === 0 && <p className="compare-note">{t('compareNone')}</p>}

        {routes && routes.length > 0 && (
          <div className="compare-grid">
            {routes.map((r, i) => (
              <article key={i} className="compare-option">
                <div className="compare-tags">
                  <strong>{t('routeNumber', { n: i + 1 })}</strong>
                  {r.duration === fastest && <span className="compare-tag">{t('fastest')}</span>}
                  {r.distance === shortest && <span className="compare-tag alt">{t('shortest')}</span>}
                </div>
                {r.via && <p className="compare-via">{t('via', { road: r.via })}</p>}
                <dl>
                  <dt>{t('distance')}</dt>
                  <dd>{fmtKm(r.distance)}</dd>
                  <dt>{t('time')}</dt>
                  <dd>{fmtDur(r.duration)}</dd>
                  <dt>{t('tolls')}</dt>
                  <dd>{tollText(r.tolls)}</dd>
                </dl>
              </article>
            ))}
          </div>
        )}

        <p className="compare-note">{t('compareNote')}</p>
        <div className="compare-actions">
          <button type="button" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
}
