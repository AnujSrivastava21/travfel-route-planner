import { useEffect, useRef, useState } from 'react';
import CityInput from './CityInput.jsx';
import { useI18n } from '@/i18n/I18n.jsx';
import CityHeader, { Sparkle } from './CityHeader.jsx';
import Icon from '@/shared/components/Icon.jsx';
import './SearchCard.css';

/** Search panel: From, To and Swap. The route is drawn as soon as both places are chosen; Search saves it to Recent plans. */
export default function SearchCard({
  cities,
  fromText, toText, setFromText, setToText,
  setFrom, setTo,
  onSwap, onLookupFrom, onLookupTo,
  sameCity, // From and To are the same: a message, and no Search
  ready, onSearch,
  onNew,
  city, // the place in the To box, for the picture
  children, // the famous places
  onBack = null, // phones: closes the card and shows the current route again
}) {
  const { t } = useI18n();
  const cardRef = useRef(null);

  // From is chosen first. Going to To while From is empty shows a message, and the cursor goes to From.
  const [fromFirst, setFromFirst] = useState(false);
  const noFrom = !fromText.trim();
  useEffect(() => {
    if (!noFrom) setFromFirst(false);
  }, [noFrom]);

  function askFrom() {
    setFromFirst(true);
    cardRef.current.querySelector('.field-input').focus();
  }

  function swap() {
    onSwap();
    if (!noFrom && !toText.trim()) askFrom(); // the only city has moved to To
  }

  const message = fromFirst && noFrom ? t('fromFirst') : sameCity ? t('sameCity') : null;

  // Search always works: when a city is missing, it goes to that box. When both are the same, it goes to To.
  function search() {
    if (ready && !sameCity) return onSearch();
    if (noFrom && toText.trim()) return askFrom();
    const boxes = [...cardRef.current.querySelectorAll('.field-input')];
    (boxes.find((box) => !box.value.trim()) || boxes[1]).focus();
  }

  return (
    <div className="search-card" ref={cardRef}>
      <CityHeader city={city} onNew={() => { setFromFirst(false); onNew(); }} />

      <div className="search-fields">
      <CityInput
        label={t('from')}
        placeholder={t('fromPlaceholder')}
        cities={cities}
        skip={toText}
        value={fromText}
        onChange={setFromText}
        onSelect={setFrom}
        onLookup={onLookupFrom}
        openUp
      />

      <button className="swap-btn" onClick={swap} aria-label={t('swap')} title={t('swap')}>
        <Icon name="swap" size={15} />
      </button>

      <CityInput
        label={t('to')}
        end
        placeholder={t('toPlaceholder')}
        cities={cities}
        skip={fromText}
        onLocked={noFrom ? askFrom : null}
        value={toText}
        onChange={setToText}
        onSelect={setTo}
        onLookup={onLookupTo}
        openUp
      />
      </div>
      {message && (
        <p className="search-message" role="alert">
          <Icon name="warning" size={15} /> {message}
        </p>
      )}

      <button type="button" className="search-btn" onClick={search} title={t('searchTitle')}>
        <Sparkle /> {t('search')}
        <svg className="search-go" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6" /></svg>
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
