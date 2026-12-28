import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import './ChangeTripBar.css';

/** Phones: "Delhi → Agra ✎" at the top while a trip is open. A tap opens the search card again. */
export default function ChangeTripBar({ from, to, onOpen }) {
  const { t } = useI18n();
  return (
    <button type="button" className="trip-change" onClick={onOpen} aria-label={`${t('changeTrip')}: ${from.name} → ${to.name}`}>
      <span>{from.name}</span>
      <svg className="trip-arrow" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10h13M11 4.5l5.5 5.5-5.5 5.5" />
      </svg>
      <span>{to.name}</span>
      <i><Icon name="pencil" size={17} /></i>
    </button>
  );
}
