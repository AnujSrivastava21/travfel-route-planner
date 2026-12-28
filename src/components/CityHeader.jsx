import { useEffect, useState } from 'react';
import roadPhoto from '../assets/road.webp';
import roadSmall from '../assets/road-small.webp';
import agraCard from '../assets/trips/agra-card.webp';
import { cityIntro } from '../data/cityIntro.js';
import { cityKey, cityTitle } from '../data/famousPlaces.js';
import { cityPhoto, heroPhoto } from '../data/photos.js';
import { useI18n } from '../i18n/I18n.jsx';
import Marked from './Marked.jsx';
import './city-header.css';

const APP_NAME = 'The Local Route';

/**
 * A photo that fades into the next one. The old photo stays until the new one has loaded, so there is never an empty
 * moment, also on a slow connection.
 */
function FadingPhoto({ src, style }) {
  const [layers, setLayers] = useState([{ src, style }]);
  const top = layers[layers.length - 1];

  useEffect(() => {
    if (top.src === src) return undefined;
    let current = true;
    const next = new Image();
    next.src = src;
    const show = () => current && setLayers((list) => [list[list.length - 1], { src, style }]);
    next.decode().then(show, show);
    return () => {
      current = false; // another city was chosen meanwhile
    };
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

  return layers.map((layer) => <img key={layer.src} className="city-pic" src={layer.src} style={layer.style} alt="" />);
}

const Mountains = () => (
  <svg viewBox="0 0 46 28" width="31" height="19" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 26L13 9l6 9M12 26L25 3l19 23z" /><path d="M25 3l-9 16 6-4 4 5 5-5 3 2z" fill="currentColor" stroke="none" transform="translate(0 6)" />
  </svg>
);
export const Sparkle = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="#f0a818" aria-hidden="true">
    <path d="M13 4c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8zM5 2.500c.3 1.5 1 2.2 2.5 2.500C6 5.3 5.3 6 5 7.5 4.7 6 4 5.3 2.5 5 4 4.7 4.7 4 5 2.500zM5 17c.2 1.2.8 1.8 2 2-1.2.2-1.8.8-2 2-.2-1.2-.8-1.8-2-2 1.2-.2 1.8-.8 2-2z" />
  </svg>
);

/**
 * The photo at the top of the search card.
 * On the front page (landing) it is the wide road photo with the headline, and once a city is chosen the photo of that
 * city with its name, a line and a tip. Beside the map it is a small photo of the city, or the road when there is none.
 * A click on the app name goes back to the front page.
 */
export default function CityHeader({ city, landing, onHome }) {
  const { t, lang } = useI18n();
  const intro = landing ? cityIntro(city, lang) : null;
  const named = landing && city; // the headline is the name of the city
  const title = named ? cityTitle(city) : t(landing ? 'landingTitle' : 'cardTitle');
  const small = cityKey(city || '') === 'agra' ? agraCard : cityPhoto(city) || roadSmall;
  const photo = landing ? heroPhoto(city) || roadPhoto : small;
  const view = intro && heroPhoto(city) ? { '--x': `${intro.x}%`, '--y': `${intro.y}%` } : undefined;
  return (
    <header className={`city-head${named ? ' with-city' : ''}${!landing && small !== agraCard ? ' plain-photo' : ''}`} style={intro ? { '--tint': intro.tint } : undefined}>
      <FadingPhoto key={landing ? 'wide-photo' : 'small-photo'} src={photo} style={view} />
      <button type="button" className="brand" onClick={onHome} title={landing ? undefined : t('goHome')}>
        {landing ? <><Mountains /> {APP_NAME}</> : <><Sparkle /> {t('brand')}</>}
      </button>
      {/* The key plays the entrance of the words again for each city */}
      <div className="city-title" key={landing ? `words-${title}` : 'words'} aria-live={landing ? 'polite' : undefined}>
        <h1 style={named ? { '--fit': Math.min(1, 16 / title.length), '--letters': title.length } : undefined}><Marked text={title} /></h1>
        {landing && (intro ? <p className="city-line">{intro.line}</p> : <p>{t('landingText')}</p>)}
        {intro && <p className="city-tip">{intro.tip}</p>}
        {!landing && <p><Marked text={`${t('cardText')} * *`} line="two" /></p>}
      </div>
    </header>
  );
}
