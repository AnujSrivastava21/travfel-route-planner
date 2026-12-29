import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fetchRouteChoices } from '@/services/road.service.js';
import { fmtDur, fmtKm } from '@/shared/lib/format.js';
import { useI18n } from '@/i18n/I18n.jsx';
import './CompareRoutes.css';

/** Marks the lowest values. No mark when a value is unknown, or when every route has the same one. */
function lowest(values) {
  if (values.some((v) => v == null)) return values.map(() => false);
  const min = Math.min(...values);
  return values.every((v) => v === min) ? values.map(() => false) : values.map((v) => v === min);
}

/**
 * Up to three driving routes for the same From and To, side by side in a table: distance, time and tolls.
 *   tolls: false when you do not drive yourself (train, flight, bus): then nothing about money is shown
 * The lowest value in each row is marked. Stops are not part of the comparison.
 * It is a native modal dialog, so the keyboard stays inside it and Escape closes it.
 */
export default function CompareRoutes({ from, to, tolls = true, onClose }) {
  const { t } = useI18n();
  const [routes, setRoutes] = useState(null);
  const [error, setError] = useState(null);
  const dialogRef = useRef(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close(); // gives the keyboard focus back to the Compare button
  }, []);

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

  function tollText(tolls) {
    if (!tolls.known) return t('tollUnknown');
    return tolls.amount ? `₹${tolls.amount.toLocaleString('en-IN')}` : t('noTolls');
  }

  // One row per thing to compare: its name, the text for each route, and the mark for the lowest one.
  const rows = routes?.length
    ? [
        { name: t('distance'), text: routes.map((r) => fmtKm(r.distance)), best: lowest(routes.map((r) => Math.round(r.distance))), tag: t('shortest') },
        { name: t('time'), text: routes.map((r) => fmtDur(r.duration)), best: lowest(routes.map((r) => r.duration)), tag: t('fastest') },
        tolls && { name: t('tolls'), text: routes.map((r) => tollText(r.tolls)), best: lowest(routes.map((r) => r.tolls.amount)), tag: t('lowestToll') },
      ].filter(Boolean)
    : [];

  return (
    <dialog
      ref={dialogRef}
      className="compare"
      aria-labelledby="compare-title"
      onCancel={onClose}
      onClick={(e) => e.target === dialogRef.current && onClose()}
    >
      <div className="compare-card">
        <div className="compare-head">
          <div>
            <h3 id="compare-title">{t('compareTitle')}</h3>
            <span className="compare-route">
              {from.name} → {to.name}
            </span>
          </div>
          <button type="button" className="compare-close" onClick={onClose}>
            {t('close')}
          </button>
        </div>

        <div aria-live="polite">
          {!routes && !error && <p className="compare-status">{t('compareLoading')}</p>}
          {error && <p className="compare-status compare-error">{error}</p>}
          {routes && routes.length < 2 && <p className="compare-status">{t('compareNone')}</p>}
        </div>

        {rows.length > 0 && (
          <>
            <table className="compare-table">
              <thead>
                <tr>
                  <td />
                  {routes.map((r, i) => (
                    <th key={i} scope="col">
                      {t('routeNumber', { n: i + 1 })}
                      {r.via && <span className="compare-via">{t('via', { road: r.via.replaceAll('/', ' / ') })}</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    {row.text.map((text, i) => (
                      <td key={i} className={row.best[i] ? 'best' : undefined}>
                        {text}
                        {row.best[i] && <span className="compare-tag">{row.tag}</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="compare-note">
              {t('compareNote')} {tolls && t('tollNote')}
            </p>
          </>
        )}
      </div>
    </dialog>
  );
}
