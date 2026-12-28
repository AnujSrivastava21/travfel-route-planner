import { clockText, toMs } from '@/features/clock/tripClock.js';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { fmtDur } from '@/shared/lib/format.js';
import './NightNote.css';

/** "2h 10m of driving in the dark", with a button to leave at a better time. night: see useNightDrive.js.
 * \u200e keeps the time in its order in Urdu, which is written from right to left. */
export default function NightNote({ night, onLeave }) {
  const { t } = useI18n();
  if (!night) return null;
  return (
    <div className="night-note">
      <Icon name="moon" size={16} />
      <span>{t('darkDrive', { time: night.minutes < 60 ? `${night.minutes} min` : fmtDur(night.minutes) })}</span>
      {night.tip && (
        <button type="button" onClick={() => onLeave(night.tip)} title={t('darkTipTitle')}>
          {t('darkTip', { time: `\u200e${clockText(toMs(night.tip))}` })}
        </button>
      )}
    </div>
  );
}
