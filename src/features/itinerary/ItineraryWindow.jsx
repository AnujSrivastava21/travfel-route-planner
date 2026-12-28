import { useEffect } from 'react';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import Itinerary from './Itinerary.jsx';
import './ItineraryWindow.css';

/** The plan in a window, with buttons to share or download it as a picture. trip: what Itinerary.jsx needs. */
export default function ItineraryWindow({ trip, onShare, onDownload, onClose }) {
  const { t } = useI18n();

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="stops-modal" role="dialog" aria-modal="true" aria-label={t('planTitle')} onClick={onClose}>
      <div className="stops-modal-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="plan-close" onClick={onClose} aria-label={t('close')} title={t('close')}>
          <Icon name="close" size={14} />
        </button>
        <Itinerary {...trip} />
        <div className="stops-modal-actions">
          <button type="button" className="second" onClick={onShare}>
            <Icon name="share" size={17} /> {t('actShare')}
          </button>
          <button type="button" onClick={onDownload}>
            <Icon name="download" size={17} /> {t('actDownload')}
          </button>
        </div>
      </div>
    </div>
  );
}
