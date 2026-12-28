import { useI18n } from '@/i18n/I18n.jsx';
import { clockText, dayText, nowInIndia, toMs, toText } from './tripClock.js';
import './LeaveAt.css';

/** Every half hour of a day: ['00:00', '00:30', …] */
const HALF_HOURS = Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

/** The day and the time you leave. leave is '2026-12-29T06:00'. */
export default function LeaveAt({ leave, onChange }) {
  const { t, lang } = useI18n();
  const [day, time] = leave.split('T');
  const times = HALF_HOURS.includes(time) ? HALF_HOURS : [...HALF_HOURS, time].sort();

  return (
    <span className="leave-at">
      {/* The date box of the browser lies over our own text, so the day looks the same everywhere */}
      <span className="pick leave-day">
        {dayText(toMs(leave), lang)}
        <input
          type="date"
          value={day}
          min={toText(nowInIndia()).slice(0, 10)}
          aria-label={t('leaveDay')}
          title={t('leaveDay')}
          onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* it opens by itself, or can be typed */ } }}
          onChange={(e) => e.target.value && onChange(`${e.target.value}T${time}`)}
        />
      </span>
      <select className="pick" dir="ltr" value={time} aria-label={t('leaveTime')} title={t('leaveTime')} onChange={(e) => onChange(`${day}T${e.target.value}`)}>
        {times.map((x) => (
          <option key={x} value={x}>{clockText(toMs(`${day}T${x}`))}</option>
        ))}
      </select>
    </span>
  );
}
