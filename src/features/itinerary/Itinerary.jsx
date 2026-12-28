import { Fragment } from 'react';
import RowTime from '@/features/clock/RowTime.jsx';
import { toMs } from '@/features/clock/tripClock.js';
import PermitNote from '@/features/permits/PermitNote.jsx';
import RowMark from '@/features/trip/RowMark.jsx';
import '@/features/trip/TripRows.css';
import { fmtDur, fmtKm } from '@/shared/lib/format.js';
import { haversineKm } from '@/shared/lib/geo.js';
import PlanMap from './PlanMap.jsx';
import './Itinerary.css';

/**
 * The plan of the whole trip: the map with the stops, the distance and time, and every place with its time.
 * It is shown in ItineraryWindow.jsx, and a second copy of it is drawn as the picture to share (TripActions.jsx).
 *   rows: useTripRows.js   leave: '2026-12-29T06:00'
 */
export default function Itinerary({ rows, leave, road, permits }) {
  const from = rows[0].point;
  const to = rows[rows.length - 1].point;
  return (
    <div className="stops-itinerary" aria-label={`Itinerary from ${from.name} to ${to.name}`}>
      <PlanMap rows={rows} road={road} />
      <div className="itinerary-body">
        <h2>{from.name} → {to.name}</h2>
        {road && <p className="itinerary-total"><strong>{fmtKm(road.distance)}</strong> {fmtDur(road.duration)}</p>}
        <PermitNote permits={permits} plain />
        <ol className="stops-order">
          {rows.map((row) => (
            <Fragment key={`${row.point.name}-${row.number}`}>
              <li className={row.stop ? undefined : 'stops-end'}>
                <RowMark row={row} />
                <div className="stops-name">
                  <span>{row.point.name}</span>
                  {(row.time || row.isFrom) && <RowTime row={row} start={toMs(leave)} />}
                </div>
              </li>
              {row.locals.map((l) => (
                <li key={l.id} className="stops-local itinerary-place">
                  <span>↳ {l.name}</span>
                  <span className="stops-local-km">{fmtKm(haversineKm(row.point, l))} away</span>
                </li>
              ))}
              {row.leg && <li className="stops-leg">↓ {row.leg}</li>}
            </Fragment>
          ))}
        </ol>
      </div>
    </div>
  );
}
