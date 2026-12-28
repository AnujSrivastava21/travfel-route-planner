import CityInput from './CityInput.jsx';
import { useI18n } from '../i18n/I18n.jsx';
import Icon from './icons.jsx';
import './recent.css';

/** Search panel: From, To and Swap. The route is drawn as soon as both places are chosen; Search saves it to Recent plans. */
export default function SearchCard({
  cities,
  fromText, toText, setFromText, setToText,
  setFrom, setTo,
  onSwap, onLookupFrom, onLookupTo,
  ready, onSearch,
  theme, onToggleTheme,
  children, // the famous places card
  onBack = null, // phones: closes the card and shows the current route again
}) {
  const { t } = useI18n();
  return (
    <div className="search-card panel">
      <div className="brand-row">
        <h1 className="brand">{t('brand')}</h1>
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          title={theme === 'dark' ? t('themeLight') : t('themeDark')}
          aria-label="Toggle light and dark theme"
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={14} /> {theme === 'dark' ? t('themeLight') : t('themeDark')}
        </button>
      </div>

      <CityInput
        label={t('from')}
        color="#16a34a"
        placeholder={t('fromPlaceholder')}
        cities={cities}
        value={fromText}
        onChange={setFromText}
        onSelect={setFrom}
        onLookup={onLookupFrom}
      />

      <button className="swap-btn" onClick={onSwap} aria-label={t('swap')} title={t('swap')}>
        <Icon name="swap" size={15} />
      </button>

      <CityInput
        label={t('to')}
        color="#dc2626"
        placeholder={t('toPlaceholder')}
        cities={cities}
        value={toText}
        onChange={setToText}
        onSelect={setTo}
        onLookup={onLookupTo}
        openUp
      />

      <button type="button" className="search-btn" onClick={onSearch} disabled={!ready} title={t('searchTitle')}>
        <Icon name="search" size={16} /> {t('search')}
      </button>
      {onBack && (
        <button type="button" className="trip-back" onClick={onBack}>
          {t('backToRoute')}
        </button>
      )}
      {children}
    </div>
  );
}
