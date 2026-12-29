import RowTime from '@/features/clock/RowTime.jsx';
import { dayText, toMs } from '@/features/clock/tripClock.js';
import RowMark from '@/features/trip/RowMark.jsx';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { fmtKm } from '@/shared/lib/format.js';
import { haversineKm } from '@/shared/lib/geo.js';
import JourneyStep from './JourneyStep.jsx';
import { journeySteps } from './journeySteps.js';
import { REACH_MODES } from './reachModes.js';
import './ModePlan.css';

/** One part of the plan: the whole trip by train, by flight or by bus. Only the bus has times, because it takes the road. */
export default function ModePlan({ group, rows, leave }) {
  const { t, lang } = useI18n();
  const { mode } = group;
  const start = toMs(leave);
  return (
    <section className="mode-plan">
      <h3><span><Icon name={mode} size={14} /></span> {t(REACH_MODES.find((m) => m.id === mode).label)}</h3>
      <ol className="stops-order">
        {journeySteps(rows, group).map((step, i) =>
          step.row ? (
            <PlanCity key={i} row={step.row}>
              {mode === 'bus' && (step.row.time || step.row.isFrom) && <RowTime row={step.row} start={start} />}
              {mode !== 'bus' && step.row.isFrom && <span className="row-time">{dayText(start, lang)}</span>}
            </PlanCity>
          ) : (
            <JourneyStep key={i} step={step} mode={mode} />
          ),
        )}
      </ol>
    </section>
  );
}

/** A city of the trip, and the places to visit there. children: its time */
export function PlanCity({ row, children }) {
  return (
    <>
      <li className={row.stop ? undefined : 'stops-end'}>
        <RowMark row={row} />
        <div className="stops-name">
          <span>{row.point.name}</span>
          {children}
        </div>
      </li>
      {row.locals.map((l) => (
        <li key={l.id} className="stops-local itinerary-place">
          <span>↳ {l.name}</span>
          <span className="stops-local-km">{fmtKm(haversineKm(row.point, l))} away</span>
        </li>
      ))}
    </>
  );
}
