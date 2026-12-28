import { useRef } from 'react';
import CityInput from './CityInput.jsx';
import { useI18n } from '../i18n/I18n.jsx';
import CityHeader, { Sparkle } from './CityHeader.jsx';
import Icon from './icons.jsx';
import './recent.css';

/** Search panel: From, To and Swap. The route is drawn as soon as both places are chosen; Search saves it to Recent plans. */
export default function SearchCard({
  cities,
  fromText, toText, setFromText, setToText,
  setFrom, setTo,
  onSwap, onLookupFrom, onLookupTo,
  ready, onSearch,
  landing = false, // the front page: the card is the whole page
  nav = null, // the front page's own top bar
  onHome,
  city, // the place in the To box, for the picture and the title
  chips = null, // the front page's popular cities
  children, // the famous places
  onBack = null, // phones: closes the card and shows the current route again
}) {
  const { t } = useI18n();
  const cardRef = useRef(null);

  // Search always works: when a city is missing, it goes to that box.
  function search() {
    if (ready) return onSearch();
    [...cardRef.current.querySelectorAll('.field-input')].find((box) => !box.value.trim())?.focus();
  }

  return (
    <div className="search-card panel" ref={cardRef}>
      <CityHeader city={city} landing={landing} onHome={onHome} />
      {nav && <nav className="landing-nav">{nav}</nav>}

      <div className="search-fields">
      <CityInput
        label={t('from')}
        color="#1c8a4b"
        placeholder={t('fromPlaceholder')}
        cities={cities}
        value={fromText}
        onChange={setFromText}
        onSelect={setFrom}
        onLookup={onLookupFrom}
        openUp
      />

      <button className="swap-btn" onClick={onSwap} aria-label={t('swap')} title={t('swap')}>
        <Icon name="swap" size={15} />
      </button>

      <CityInput
        label={t('to')}
        color="#cf3327"
        placeholder={t('toPlaceholder')}
        cities={cities}
        value={toText}
        onChange={setToText}
        onSelect={setTo}
        onLookup={onLookupTo}
        openUp
      />
      </div>

      <button type="button" className="search-btn" onClick={search} title={t('searchTitle')}>
        {landing ? <Icon name="search" size={17} /> : <Sparkle />} {t('search')}
        {!landing && (
          <svg className="search-go" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6" /></svg>
        )}
      </button>
      {chips}
      {onBack && (
        <button type="button" className="trip-back" onClick={onBack}>
          {t('backToRoute')}
        </button>
      )}
      {children}
    </div>
  );
}
