import { useShowTime } from '@/features/clock/ShowTime.jsx';
import { clockText } from '@/features/clock/tripClock.js';
import { farKm, NO_TIME } from '@/features/how-to-reach/journeySteps.js';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { fmtDur, fmtKm } from '@/shared/lib/format.js';
import FlightWay from './FlightWay.jsx';
import './ModeLines.css';

/**
 * The bottom card when Train, Flight or Bus is ticked: one line for each, all the way to the destination.
 *   train, flight : station - - - station (a curve for the flight) ——— 356 km ——— Keylong. The last part, by road, is there when the station is outside the city
 *   bus           : bus stand ——— bus stand. It takes the road, so it has the km and the time of the road
 *   groups        : from useJourney.js
 */
export default function ModeLines({ groups, from, to, road, times }) {
  return (
    <ul className="mode-lines" data-no-translate>
      {groups.map((group) => (
        <ModeLine key={group.mode} group={group} from={from} to={to} road={group.mode === 'bus' ? road : null} times={times} />
      ))}
    </ul>
  );
}

function ModeLine({ group: { mode, from: start, to: finish, leg }, from, to, road, times }) {
  const { t } = useI18n();
  const { showTime } = useShowTime();
  const startKm = farKm(start);
  const lastKm = farKm(finish) && `${farKm(finish)}${showTime && leg?.road ? ` · ${fmtDur(leg.road.duration)}` : ''}`;
  const timed = road && showTime && times;
  const note = showTime && NO_TIME[mode] ? t(NO_TIME[mode]) : null;
  const way = road ? `${fmtKm(road.distance)}${showTime ? ` · ${fmtDur(road.duration)}` : ''}` : note;

  return (
    <li>
      <span className="mode-icon"><Icon name={mode} size={13} /></span>
      <Stand place={start} missing={t(mode === 'bus' ? 'reachNoBus' : 'reachNone')} detail={startKm ? `${startKm} · ${from.name}` : from.name} time={timed ? times[0].leave : null} />
      <Way kind={road ? 'road' : mode === 'flight' ? 'air' : 'line'} text={way} last={!lastKm} first />
      <Stand place={finish} missing={t(mode === 'bus' ? 'reachNoBus' : 'reachNone')} detail={lastKm ? null : to.name} time={timed ? times[times.length - 1].arrive : null} end={!lastKm} />
      {lastKm && (
        <>
          <Way kind="road" text={lastKm} last />
          <span className="mode-stand mode-goal"><b title={to.name}>{to.name}</b></span>
        </>
      )}
      {/* Narrow cards have no room for this in the line, so it stands under it */}
      {(note || lastKm) && (
        <span className="mode-under">
          {note && <span><Icon name="clock" size={11} /> {note}</span>}
          {lastKm && <span><Icon name="road" size={11} /> <bdi dir="ltr">{lastKm} → <b>{to.name}</b></bdi></span>}
        </span>
      )}
    </li>
  );
}

/** A station, airport or bus stand: its name, and under it the code, the city and the time. */
function Stand({ place, missing, detail, time, end = false }) {
  return (
    <span className={`mode-stand${end ? ' mode-end' : ''}`}>
      <b title={place?.name}>{place ? place.name : missing}</b>
      <small>
        {place?.code && <span className="code-chip" dir="ltr">{place.code}</span>}
        {detail && <bdi dir="ltr">{detail}</bdi>}
        {time != null && <bdi dir="ltr" className="mode-time">{clockText(time)}</bdi>}
      </small>
    </span>
  );
}

/** The way between two of them. kind: 'road' (gold), 'line' (dashed, for a train) or 'air' (a curve, FlightWay.jsx). */
function Way({ kind, text, first = false, last = false }) {
  return <span className={`mode-way by-${kind}${first ? ' is-first' : ''}${last ? ' is-last' : ''}`}>{kind === 'air' && <FlightWay />}{text && <em>{text}</em>}</span>;
}
