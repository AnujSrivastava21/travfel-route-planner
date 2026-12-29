import { LANGUAGES } from '@/i18n/languages.js';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import './TopBar.css';

/** The small bar at the top right: language, light or dark, and the welcome tour. On phones the language is only its letters: EN. */
export default function TopBar({ theme, onToggleTheme, onOpenTour }) {
  const { t, lang, setLang } = useI18n();
  const themeName = t(theme === 'dark' ? 'themeLight' : 'themeDark');
  return (
    <header className="hero-bar">
      <label className="hero-lang">
        <Icon name="globe" size={17} />
        <span className="lang-short" aria-hidden="true" data-no-translate>{lang.toUpperCase()}</span>
        <select className="lang-select" value={lang} onChange={(e) => setLang(e.target.value)} aria-label={t('language')} title={t('language')}>
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="theme-toggle" onClick={onToggleTheme} aria-label={themeName} title={themeName}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
      </button>
      <button type="button" className="tour-help" onClick={onOpenTour} aria-label={t('tourOpen')} title={t('tourOpen')}>
        ?
      </button>
    </header>
  );
}
