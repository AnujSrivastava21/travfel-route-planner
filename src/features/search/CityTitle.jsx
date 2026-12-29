import { useMemo } from 'react';
import { LANGUAGES } from '@/i18n/languages.js';
import { useI18n } from '@/i18n/I18n.jsx';
import { useSlideshow } from './useSlideshow.js';
import './CityTitle.css';

const EVERY_MS = 4000; // how long one text stays
const TEXTS = ['cardTitle', 'cardTitle2', 'cardTitle3', 'cardTitle4']; // the words are in src/i18n/locales

/**
 * The headline under the logo. It changes every few seconds, and waits while the mouse is over the photo.
 *   box : ref of the top of the card
 */
export default function CityTitle({ box }) {
  const { t, lang } = useI18n();
  const texts = useMemo(() => {
    // Google translates Chinese live, and every new text would cost a request: it keeps the first text.
    const isLive = LANGUAGES.some((l) => l.code === lang && l.google);
    return (isLive ? TEXTS.slice(0, 1) : TEXTS).map((key) => t(key));
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const text = useSlideshow(texts, box, EVERY_MS);
  return (
    <div className="city-title">
      <h1><span key={text}>{text}</span></h1>
      {t('cardText') && <p>{t('cardText')}</p>}
      <svg className="mini-road" viewBox="0 0 76 10" aria-hidden="true"><rect width="76" height="10" rx="5" /><path d="M9 5H70" /></svg>
    </div>
  );
}
