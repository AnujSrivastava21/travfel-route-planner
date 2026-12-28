import { useI18n } from '@/i18n/I18n.jsx';
import './OfflineNote.css';

/** Shown while there is no internet connection. */
export default function OfflineNote() {
  const { t } = useI18n();
  return <div className="offline-note" role="status">{t('offline')}</div>;
}
