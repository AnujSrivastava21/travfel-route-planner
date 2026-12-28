import { useEffect, useState } from 'react';
import roadSmall from '../assets/road-small.webp';
import agraCard from '../assets/trips/agra-card.webp';
import { cityKey } from '../data/famousPlaces.js';
import { cityPhoto } from '../data/photos.js';
import { useI18n } from '../i18n/I18n.jsx';
import './city-header.css';

/**
 * A photo that fades into the next one. The old photo stays until the new one has loaded, so there is never an empty
 * moment, also on a slow connection.
 */
function FadingPhoto({ src }) {
  const [layers, setLayers] = useState([{ src }]);
  const top = layers[layers.length - 1];

  useEffect(() => {
    if (top.src === src) return undefined;
    let current = true;
    const next = new Image();
    next.src = src;
    const show = () => current && setLayers((list) => [list[list.length - 1], { src }]);
    next.decode().then(show, show);
    return () => {
      current = false; // another city was chosen meanwhile
    };
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

  return layers.map((layer) => <img key={layer.src} className="city-pic" src={layer.src} alt="" />);
}

export const Sparkle = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="#f0a818" aria-hidden="true">
    <path d="M13 4c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8zM5 2.5c.3 1.5 1 2.2 2.5 2.5C6 5.3 5.3 6 5 7.5 4.7 6 4 5.3 2.5 5 4 4.7 4.7 4 5 2.5zM5 17c.2 1.2.8 1.8 2 2-1.2.2-1.8.8-2 2-.2-1.2-.8-1.8-2-2 1.2-.2 1.8-.8 2-2z" />
  </svg>
);

/**
 * The top of the search card: a photo of the chosen city, or mountains when there is none, with the headline.
 * A click on the app name starts a new, empty trip.
 */
export default function CityHeader({ city, onNew }) {
  const { t } = useI18n();
  const photo = cityKey(city || '') === 'agra' ? agraCard : cityPhoto(city) || roadSmall;
  return (
    <header className={`city-head${photo === agraCard ? '' : ' plain-photo'}`}>
      <FadingPhoto src={photo} />
      <button type="button" className="brand" onClick={onNew} title={t('newTrip')}><Sparkle /> {t('brand')}</button>
      <div className="city-title">
        <h1>{t('cardTitle')}</h1>
        <p>
          {t('cardText')}{' '}
          <svg className="strokes" viewBox="0 0 340 24" fill="currentColor" preserveAspectRatio="none" aria-hidden="true"><path d="M0 9C96-1 236-1 340 5c-104-2-240 0-339 8zM88 11c56-1 112 3 166 11-56-4-110-7-166-8z" /></svg>
        </p>
      </div>
    </header>
  );
}
