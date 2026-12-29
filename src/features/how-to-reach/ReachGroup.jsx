import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import CodeChip from './CodeChip.jsx';
import './ReachGroup.css';

/** One way to travel: its icon, and the nearest place for From (green dot) and for To (red dot). */
export default function ReachGroup({ group, from, to, showToast }) {
  const { t } = useI18n();
  const row = (end, place, city) => (
    <li className={`reach-${end}`}>
      <span>
        <b>{place ? place.name : t(group.mode === 'bus' ? 'reachNoBus' : 'reachNone')}</b>
        <small>{place ? t(place.far.key, { km: place.far.km, city }) : city}</small>
      </span>
      {place?.code && <CodeChip code={place.code} showToast={showToast} />}
    </li>
  );
  return (
    <div className="reach-group" data-no-translate>
      <span className="reach-mode"><Icon name={group.mode} size={12} /></span>
      <ul>
        {row('from', group.from, from)}
        {row('to', group.to, to)}
      </ul>
    </div>
  );
}
