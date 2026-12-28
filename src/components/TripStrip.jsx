import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { stripPlaces, stripTowns } from '../utils/tripStrip.js';
import { fmtKm } from '../utils/format.js';
import { useI18n } from '../i18n/I18n.jsx';
import { nearbyText } from './TripTools.jsx';
import Icon from './icons.jsx';
import './strip.css';

export const samePlace = (a, b) => Boolean(a && b) && a.name === b.name && a.lat === b.lat && a.lng === b.lng;

/**
 * The trip strip: buttons for petrol, food, hotels and EV charging (children), and the whole journey as one line with
 * the towns under it. Over it stand only the places the user chose: added to the trip, or picked in the list or on the
 * map. A click on one shows it on the map, another click puts it away. The cross takes it off the line, and out of the
 * trip when it was added.
 * On wide screens it stands under the map, on phones it is part of the panel (strip.css).
 */
export default function TripStrip(props) {
  if (!props.line && !props.loading) return null; // no road, so no distances to show
  return <Strip {...props} />;
}

function Strip({ line, found, kind, focus, onPick, onClose, loading, children }) {
  const { t } = useI18n();
  const ref = useRef(null);
  const [width, setWidth] = useState(300);

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);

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
            {towns.map((x) => (
              <div key={`${x.name}-${x.atKm}`} className={`strip-town${x.stop ? ' stop' : x.at > 0 && x.at < 1 ? ' mid' : ''}`} style={{ insetInlineStart: `${x.at * 100}%` }} title={x.name}>
                <i />
                {x.named && (
                  <span>
                    {x.name}
                    <small>{fmtKm(x.atKm)}</small>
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
