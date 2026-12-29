import { useI18n } from '@/i18n/I18n.jsx';
import TimeSwitch from '@/features/clock/TimeSwitch.jsx';
import ReachGroup from './ReachGroup.jsx';
import ReachToggles from './ReachToggles.jsx';
import './ReachBox.css';

/**
 * "Show nearest" on the trip card: boxes for train, flight and bus, and below them the nearest station, airport and bus stand of both cities.
 * In its corner is the switch for the times of the trip.
 *   reach: from useReach.js   groups: from useJourney.js
 */
export default function ReachBox({ from, to, reach, groups, showToast }) {
  const { t } = useI18n();
  return (
    <section className="reach" aria-label={t('reachTitle')}>
      <TimeSwitch />
      <ReachToggles on={reach.on} onToggle={reach.toggle} />
      {groups.map((group) => (
        <ReachGroup key={group.mode} group={group} from={from.name} to={to.name} showToast={showToast} />
      ))}
      {groups.length > 0 && <p className="reach-note">{t('reachCheck')}</p>}
    </section>
  );
}
