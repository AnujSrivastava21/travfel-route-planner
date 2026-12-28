import { LANGUAGES } from '../i18n/strings.js';
import { useI18n } from '../i18n/I18n.jsx';
import Icon from './icons.jsx';

/** The small bar at the top right: language, light or dark, and the welcome tour. */
export default function HeroBar({ theme, onToggleTheme, onOpenTour = null }) {
  const { t, lang, setLang } = useI18n();
  const themeName = t(theme === 'dark' ? 'themeLight' : 'themeDark');
  return (
    <header className="hero-bar">
      <label className="hero-lang">
        <Icon name="globe" size={17} />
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
      {onOpenTour && (
        <button type="button" className="tour-help" onClick={onOpenTour} aria-label={t('tourOpen')} title={t('tourOpen')}>
          ?
        </button>
      )}
    </header>
  );
}
