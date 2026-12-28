import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import './SharedNote.css';

/** On top of a trip that was opened from a link: it is not saved until the user wants it. */
export default function SharedNote({ replaces, onSave }) {
  const { t } = useI18n();
  return (
    <div className="shared-note" role="status">
      <span>
        <Icon name="share" size={14} /> {t(replaces ? 'sharedReplace' : 'sharedNote')}
      </span>
      <button type="button" onClick={onSave}>{t('sharedSave')}</button>
    </div>
  );
}
