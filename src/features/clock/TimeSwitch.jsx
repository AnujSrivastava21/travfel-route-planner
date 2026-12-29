import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { useShowTime } from './ShowTime.jsx';
import './TimeSwitch.css';

/** The switch that shows or hides all times of the trip. */
export default function TimeSwitch() {
  const { t } = useI18n();
  const { showTime, toggleTime } = useShowTime();
  return (
    <button type="button" className="time-switch" role="switch" aria-checked={showTime} onClick={toggleTime}>
      <Icon name="clock" size={11} />
      {t('time')}
      <i />
    </button>
  );
}
