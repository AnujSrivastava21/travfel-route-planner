import { Fragment } from 'react';
import RowTime from '@/features/clock/RowTime.jsx';
import { toMs } from '@/features/clock/tripClock.js';
import ModePlan, { PlanCity } from '@/features/how-to-reach/ModePlan.jsx';
import PermitNote from '@/features/permits/PermitNote.jsx';
import '@/features/trip/TripRows.css';
import { fmtDur, fmtKm } from '@/shared/lib/format.js';
import PlanMap from './PlanMap.jsx';
import PlanSignature from './PlanSignature.jsx';
import './Itinerary.css';

/**
 * The plan of the whole trip: the map with the stops, the distance and time, and every place with its time.
 * When Train, Flight or Bus is ticked, it has one part for each of them (ModePlan.jsx) in place of the road.
 * It is shown in ItineraryWindow.jsx, and a second copy of it is drawn as the picture to share (TripActions.jsx).
 *   rows: useTripRows.js   leave: '2026-12-29T06:00'   journey: useJourney.js
 *   signed: with the website's name at the bottom (only the picture)
 */
export default function Itinerary({ rows, leave, road, permits, journey, signed = false }) {
  const from = rows[0].point;
  const to = rows[rows.length - 1].point;
  const byRoad = !journey.main; // a bus takes the road too
  return (
    <div className="stops-itinerary" aria-label={`Itinerary from ${from.name} to ${to.name}`}>
      <PlanMap rows={rows} road={road} main={journey.main} />
      <div className="itinerary-body">
        <h2>{from.name} → {to.name}</h2>
        {road && byRoad && <p className="itinerary-total"><strong>{fmtKm(road.distance)}</strong> {fmtDur(road.duration)}</p>}
        <PermitNote permits={permits} plain />
        {journey.groups.map((group) => <ModePlan key={group.mode} group={group} rows={rows} leave={leave} />)}
        {!journey.groups.length && (
          <ol className="stops-order">
            {rows.map((row) => (
              <Fragment key={`${row.point.name}-${row.number}`}>
                <PlanCity row={row}>{(row.time || row.isFrom) && <RowTime row={row} start={toMs(leave)} />}</PlanCity>
                {row.leg && <li className="stops-leg">↓ {row.leg}</li>}
              </Fragment>
            ))}
          </ol>
        )}
      </div>
      {signed && <PlanSignature />}
    </div>
  );
}
