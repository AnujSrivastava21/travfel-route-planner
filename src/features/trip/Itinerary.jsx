import { forwardRef, Fragment } from 'react';
import RowTime from '@/features/clock/RowTime.jsx';
import { toMs } from '@/features/clock/tripClock.js';
import { fmtDur, fmtKm } from '@/shared/lib/format.js';
import { haversineKm } from '@/shared/lib/geo.js';
import RowMark from './RowMark.jsx';
import './Itinerary.css';

/** The plan of the whole trip on one card. It is shown in ItineraryWindow.jsx and drawn as the picture to share. */
export default forwardRef(function Itinerary({ rows, leave, road }, ref) {
  const from = rows[0].point;
  const to = rows[rows.length - 1].point;
  return (
    <div className="stops-itinerary" ref={ref} aria-label={`Itinerary from ${from.name} to ${to.name}`}>
      <div className="itinerary-head">
        <span>{from.name} → {to.name}</span>
        {road && <span className="itinerary-total">{fmtKm(road.distance)} · {fmtDur(road.duration)}</span>}
      </div>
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
  );
});
