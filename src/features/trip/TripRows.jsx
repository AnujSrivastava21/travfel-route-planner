import { Fragment, useState } from 'react';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { useShowTime } from '@/features/clock/ShowTime.jsx';
import RowTime from '@/features/clock/RowTime.jsx';
import { toMs } from '@/features/clock/tripClock.js';
import JourneyStep from '@/features/how-to-reach/JourneyStep.jsx';
import { journeySteps } from '@/features/how-to-reach/journeySteps.js';
import RowMark from './RowMark.jsx';
import RowPlaces from './RowPlaces.jsx';
import { useSights } from './useSights.js';
import './TripRows.css';

/**
 * From, the stops and To, one under the other, with the time at each and the distance between them.
 * The arrow of a row opens the famous places of that city (RowPlaces.jsx), the × takes a stop out.
 *   main     : the train or flight of the trip (useJourney.js). Then the stations stand between the cities, and no times
 *   hideLegs : no distances yet, because the road of a new trip is still loading
 */
export default function TripRows({ rows, main, leave, onLeave, onStay, knownPlaces, hideLegs, onRemove, onAddLocal, onRemoveLocal, showToast }) {
  const { t } = useI18n();
  const { showTime } = useShowTime();
  const [openKey, setOpenKey] = useState(null); // the row whose places are open
  const { sights, loadSights } = useSights();

  function toggle(row) {
    if (openKey === row.key) {
      setOpenKey(null);
      return;
    }
    setOpenKey(row.key);
    loadSights(row.key, row.point.name);
  }

  return (
    <ol className="stops-order">
      {(main ? journeySteps(rows, main) : rows.map((row) => ({ row }))).map((step, i) => {
        if (!step.row) return <JourneyStep key={i} step={step} mode={main.mode} showTime={showTime} />;
        const { row } = step;
        const { key, point, stop } = row;
        const open = openKey === key;
        return (
          <Fragment key={`${point.name}-${row.number}`}>
            <li className={stop ? undefined : 'stops-end'}>
              <RowMark row={row} />
              <div className="stops-name">
                <span>{point.name}</span>
                {showTime && !main && <RowTime row={row} leave={leave} start={toMs(leave)} onLeave={onLeave} onStay={onStay} />}
              </div>
              <button
                type="button"
                className={`stops-arrow${open ? ' open' : ''}`}
                aria-expanded={open}
                aria-label={`Places in ${point.name}`}
                title={`Places in ${point.name}`}
                onClick={() => toggle(row)}
              >
                {row.locals.length > 0 && <span className="stops-count">{row.locals.length}</span>}
              </button>
              {stop && (
                <button type="button" className="stops-x" onClick={() => onRemove(stop.id)} aria-label={`Remove ${stop.name}`}>
                  <Icon name="close" size={11} />
                </button>
              )}
            </li>
            {open && (
              <RowPlaces row={row} rows={rows} knownPlaces={knownPlaces} sights={sights[key]} onAddLocal={onAddLocal} onRemoveLocal={onRemoveLocal} onFail={(place) => showToast(t('famousFail', { place }))} />
            )}
            {row.leg && !hideLegs && !main && <li className="stops-leg">↓ {showTime ? row.leg : row.legKm}</li>}
          </Fragment>
        );
      })}
    </ol>
  );
}
