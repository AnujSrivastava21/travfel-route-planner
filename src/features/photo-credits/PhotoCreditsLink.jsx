import { useI18n } from '@/i18n/I18n.jsx';
import './PhotoCreditsLink.css';

/** The small link at the bottom left of the map. The licences of the photos ask for it. On phones it stands under the places. */
export default function PhotoCreditsLink({ onOpen }) {
  const { t } = useI18n();
  return <button type="button" className="credit-link map-credits" onClick={onOpen}>{t('photoCredits')}</button>;
}
