import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import './NearbyButtons.css';
import '@/features/nearby/kinds.css';

/** The kinds of places, with their labels. Each kind has an icon of the same name in Icon.jsx. */
const NEARBY_KINDS = { petrol: 'nearPetrol', food: 'nearFood', hotels: 'nearHotels', ev: 'nearEv' };

/**
 * The kinds that make sense: all of them when you drive yourself, food and hotels in a bus, and none by train or flight.
 *   journey: from useJourney.js
 */
export function kindsFor({ groups, main }) {
  if (main) return [];
  return groups.length ? ['food', 'hotels'] : Object.keys(NEARBY_KINDS);
}

/**
 * Petrol, food, hotels and EV charging: a click searches along the road, another click hides them again.
 *   kinds: from kindsFor()
 */
export default function NearbyButtons({ nearby, onToggle, kinds }) {
  const { t } = useI18n();
  const { kind, items, ready } = nearby;
  if (!kinds.length) return null;
  return (
    <div className="near-kinds" role="group" aria-label={t('toolsTitle')}>
      {kinds.map((key) => (
        <button key={key} type="button" className={`kind-${key}${kind === key ? ' on' : ''}`} aria-pressed={kind === key} disabled={!ready} onClick={() => onToggle(key)}>
          <span className="near-stamp"><Icon name={key} size={15} /></span>
          {t(NEARBY_KINDS[key])}
          {kind === key && items.length > 0 && <em>{items.length}</em>}
        </button>
      ))}
    </div>
  );
}
