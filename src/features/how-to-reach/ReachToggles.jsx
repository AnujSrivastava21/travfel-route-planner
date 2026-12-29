import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { REACH_MODES } from './reachModes.js';
import './ReachToggles.css';

/** The boxes to tick: Train, Flight and Bus. */
export default function ReachToggles({ on, onToggle }) {
  const { t } = useI18n();
  return (
    <fieldset className="reach-toggles">
      <legend>{t('reachTitle')}</legend>
      <div>
        {REACH_MODES.map(({ id, label }) => (
          <label key={id}>
            <input type="checkbox" checked={on.includes(id)} onChange={() => onToggle(id)} />
            <i><Icon name="check" size={9} /></i>
            <Icon name={id} size={11} />
            {t(label)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
