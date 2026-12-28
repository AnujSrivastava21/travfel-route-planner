import { useI18n } from '@/i18n/I18n.jsx';
import LeaveAt from './LeaveAt.jsx';
import { clockText, dayText, sameDay, STAYS, stayText } from './tripClock.js';
import './RowTime.css';

/**
 * The line under a place of the trip: "Leave Tue, 29 Dec 6:00 AM", "Reach 8:47 AM · Stay 30 min", "Reach 4:12 PM".
 *   row      : a row of useTripRows.js, with its time { arrive, stay } (null while the road is looked up)
 *   leave    : when the trip starts, '2026-12-29T06:00'
 *   dir="ltr" : a time is read from left to right in Urdu too
 *   onLeave, onStay : left out in the plan, where nothing can be changed
 */
export default function RowTime({ row, leave, start, onLeave = null, onStay = null }) {
  const { t, lang } = useI18n();
  if (row.isFrom) {
    return (
      <span className="row-time">
        {t('leaveAt')} {onLeave ? <LeaveAt leave={leave} onChange={onLeave} /> : `${dayText(start, lang)} · ${clockText(start)}`}
      </span>
    );
  }
  if (!row.time) return <span className="row-time">…</span>;
  const { arrive, stay } = row.time;
  return (
    <span className="row-time">
      <span className={row.stop && onStay ? 'reach-word' : undefined}>{t('reachAt')}</span> <b>{!sameDay(arrive, start) && `${dayText(arrive, lang, true)} `}<bdi dir="ltr">{clockText(arrive)}</bdi></b>
      {row.stop && (onStay || stay !== 0) && (
        <>
          {onStay ? (
            <select className="pick" dir="ltr" value={stay} aria-label={`${t('stayFor')}: ${row.point.name}`} onChange={(e) => onStay(row.stop.id, e.target.value === 'night' ? 'night' : Number(e.target.value))}>
              {STAYS.map((s) => (
                <option key={s} value={s}>{stayText(s, t)}</option>
              ))}
            </select>
          ) : (
            <span>· {stayText(stay, t)}</span>
          )}
        </>
      )}
    </span>
  );
}
