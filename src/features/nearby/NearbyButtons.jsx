import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import './NearbyButtons.css';
import '@/features/nearby/kinds.css';

/** The kinds of places, with their labels. Each kind has an icon of the same name in Icon.jsx. */
const NEARBY_KINDS = { petrol: 'nearPetrol', food: 'nearFood', hotels: 'nearHotels', ev: 'nearEv' };

/** Petrol, food, hotels and EV charging: a click searches along the road, another click hides them again. */
export default function NearbyButtons({ nearby, onToggle }) {
  const { t } = useI18n();
  const { kind, items, ready } = nearby;
  return (
    <div className="near-kinds" role="group" aria-label={t('toolsTitle')}>
      {Object.entries(NEARBY_KINDS).map(([key, label]) => (
        <button key={key} type="button" className={`kind-${key}${kind === key ? ' on' : ''}`} aria-pressed={kind === key} disabled={!ready} onClick={() => onToggle(key)}>
          <span className="near-stamp"><Icon name={key} size={15} /></span>
          {t(label)}
          {kind === key && items.length > 0 && <em>{items.length}</em>}
        </button>
      ))}
    </div>
  );
}
