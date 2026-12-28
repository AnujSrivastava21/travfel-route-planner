import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { stripPlaces, stripTowns } from './packLabels.js';
import { clockText, onLine, timeAtKm } from '@/features/clock/tripClock.js';
import { fmtKm } from '@/shared/lib/format.js';
import { samePlace } from '@/shared/lib/place.js';
import { useI18n } from '@/i18n/I18n.jsx';
import { nearbyText } from '@/features/nearby/nearbyText.js';
import Icon from '@/shared/components/Icon.jsx';
import './TripLine.css';
import '@/features/nearby/kinds.css';

/**
 * The trip strip: buttons for petrol, food, hotels and EV charging (children), and the whole journey as one line with
 * the towns under it, each with its km and the time you are there. The part in the dark is blue. Over it stand only the places the user chose: added to the trip, or picked in the list or on the
 * map. A click on one shows it on the map, another click puts it away. The cross takes it off the line, and out of the
 * trip when it was added.
 * On wide screens it stands under the map, on phones it is part of the panel (TripLine.css).
 */
export default function TripLine(props) {
  if (!props.line && !props.loading) return null; // no road, so no distances to show
  return <Strip {...props} />;
}

function Strip({ line, times, night, found, kind, focus, onPick, onClose, loading, children }) {
  const { t } = useI18n();
  const ref = useRef(null);
  const [width, setWidth] = useState(300);

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);

  const clock = useMemo(() => onLine(times, line?.pointKms), [times, line]);
  const towns = useMemo(() => (line ? stripTowns(line, width) : []), [line, width]);
  const places = useMemo(() => {
    if (!line) return [];
    const at = focus && (found[focus.kind]?.find((p) => samePlace(p, focus)) || line.added.find((p) => samePlace(p, focus)));
    return stripPlaces(line, width, at ? { ...at, kind: focus.kind } : null);
  }, [found, line, width, focus]);

  return (
    <section className="strip" aria-label={t('stripTitle')}>
      {children}
      <div className="strip-line" ref={ref}>
        {loading || !line ? (
          <div className="strip-wait" aria-hidden="true">
            {[0, 33, 66, 100].map((x) => (
              <span key={x} style={{ insetInlineStart: `${x}%` }} />
            ))}
          </div>
        ) : (
          <>
            {night?.parts.map((p) => (
              <span key={p.fromKm} className="strip-night" style={{ insetInlineStart: `${(p.fromKm / line.km) * 100}%`, width: `${((p.toKm - p.fromKm) / line.km) * 100}%` }} />
            ))}
            {towns.map((x) => (
              <div key={`${x.name}-${x.atKm}`} className={`strip-town${x.stop ? ' stop' : x.at > 0 && x.at < 1 ? ' mid' : ''}`} style={{ insetInlineStart: `${x.at * 100}%` }} title={x.name}>
                <i />
                {x.named && (
                  <span>
                    {x.name}
                    <small>{fmtKm(x.atKm)}</small>
                    {clock && <small className="strip-time" dir="ltr">{clockText(timeAtKm(clock, x.atKm))}</small>}
                  </span>
                )}
              </div>
            ))}
            {places.map((p) => (
              <Fragment key={`${p.name}|${p.lat}|${p.lng}`}>
              <button
                type="button"
                className={`strip-place kind-${p.kind}${p.on ? ' on' : ''}${p.named ? ' named' : ''}`}
                style={{ insetInlineStart: p.left, width: p.wide, '--tip': `${Math.min(p.wide - 8, Math.max(8, p.x - p.left))}px` }}
                aria-pressed={Boolean(p.on)}
                aria-label={`${p.name}, ${fmtKm(p.atKm)}`}
                title={p.ref ? `${p.name}, ${nearbyText(t, p)}` : `${p.name}, ${fmtKm(p.atKm)}`}
                onClick={() => onPick(p)}
              >
                <Icon name={p.kind || 'check'} size={14} />
                {p.named && (
                  <>
                    <b>{p.name}</b>
                    <span>{fmtKm(p.atKm)}</span>
                  </>
                )}
              </button>
              {p.named && (
                <button type="button" className="strip-x" style={{ insetInlineStart: p.left + p.wide - 25 }} aria-label={`${t('close')}: ${p.name}`} title={t('close')} onClick={() => onClose(p)}>
                  <Icon name="close" size={10} />
                </button>
              )}
              </Fragment>
            ))}
            {kind && !places.length && <p className="strip-hint">{t('stripHint')}</p>}
          </>
        )}
      </div>
    </section>
  );
}
