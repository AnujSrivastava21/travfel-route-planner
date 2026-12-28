import { useLayoutEffect, useRef } from 'react';
import { photoCredits } from '@/data/photos.js';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import './PhotoCredits.css';

/** Who took the photos, and under which licence. The licences ask for this list. */
export default function PhotoCredits({ onClose }) {
  const { t } = useI18n();
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close(); // gives the keyboard focus back to the link
  }, []);
  return (
    <dialog ref={ref} className="credits" aria-labelledby="credits-title" onCancel={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div>
        <header>
          <h2 id="credits-title">{t('photoCredits')}</h2>
          <button type="button" onClick={onClose} aria-label={t('close')} title={t('close')}>
            <Icon name="close" size={14} />
          </button>
        </header>
        <p>{t('creditsNote')}</p>
        <ul>
          {photoCredits().map((c) => (
            <li key={c.url + c.title}>
              <a href={c.url} target="_blank" rel="noreferrer">{c.title}</a>
              <span>{c.author}, {c.licence}</span>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
